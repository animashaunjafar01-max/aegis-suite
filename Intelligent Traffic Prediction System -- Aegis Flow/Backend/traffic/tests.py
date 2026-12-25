import datetime
import hashlib
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth.hashers import make_password
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from .models import AdminUser, Prediction
from .predictor import LABELS, load_model


class PredictionTests(TestCase):
    def setUp(self):
        load_model.cache_clear()
        self.addCleanup(load_model.cache_clear)

    def test_real_model_loads_and_predicts(self):
        response = self.client.post("/predict/", {"speed": 40, "weather": "rainy"},
                                    content_type="application/json")
        self.assertEqual(response.status_code, 200)
        self.assertIn(response.json()["result"], LABELS.values())
        self.assertEqual(Prediction.objects.count(), 1)

    def test_same_input_gives_same_answer(self):
        results = {
            self.client.post("/predict/", {"speed": 40}, content_type="application/json").json()["result"]
            for _ in range(5)
        }
        self.assertEqual(len(results), 1)

    def test_labels_match_the_training_encoder(self):
        # scikit-learn's LabelEncoder sorts class names alphabetically.
        expected = dict(enumerate(sorted(["Low", "Medium", "High"])))
        self.assertEqual(LABELS, expected)

    def test_missing_model_is_an_error_not_a_guess(self):
        with override_settings(MODEL_DIR=Path("/does/not/exist")), self.assertLogs("traffic.views"):
            response = self.client.post("/predict/", {}, content_type="application/json")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(Prediction.objects.count(), 0)

    def test_bad_input_is_rejected(self):
        for body in ({"speed": "fast"}, {"speed": "nan"}, {"length": -5}, [1, 2]):
            response = self.client.post("/predict/", body, content_type="application/json")
            self.assertEqual(response.status_code, 400, body)


class AdminTests(TestCase):
    def setUp(self):
        AdminUser.objects.create(username="jafar", password_hash=make_password("a-long-test-password"))

    def login(self, password="a-long-test-password"):
        return self.client.post("/admin-login/", {"username": "jafar", "password": password},
                                content_type="application/json")

    def auth(self):
        return {"HTTP_AUTHORIZATION": f"Bearer {self.login().json()['token']}"}

    def test_login(self):
        self.assertEqual(self.login().status_code, 200)
        self.assertEqual(self.login("wrong").status_code, 401)

    def test_admin_endpoints_need_a_login(self):
        self.assertEqual(self.client.post("/admin-upload/").status_code, 401)
        self.assertEqual(self.client.post("/admin-retrain/").status_code, 401)
        self.assertEqual(self.client.get("/admin-model/").status_code, 401)

    def test_model_info_works_when_logged_in(self):
        response = self.client.get("/admin-model/", **self.auth())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["feature_count"], 23)

    def test_upload_accepts_only_csv(self):
        file = SimpleUploadedFile("data.txt", b"a,b")
        response = self.client.post("/admin-upload/", {"file": file}, **self.auth())
        self.assertEqual(response.status_code, 400)

    def test_old_guessable_token_no_longer_works(self):
        old = hashlib.sha256(f"jafar{datetime.date.today()}".encode()).hexdigest()
        response = self.client.post("/admin-verify/", {"username": "jafar", "token": old},
                                    content_type="application/json")
        self.assertEqual(response.status_code, 401)

    def test_expired_token_is_rejected(self):
        token = self.login().json()["token"]
        with patch("traffic.auth.TOKEN_MAX_AGE_SECONDS", -1):
            response = self.client.post("/admin-verify/", {"username": "jafar", "token": token},
                                        content_type="application/json")
        self.assertEqual(response.status_code, 401)

    def test_nobody_can_create_an_admin_over_the_web(self):
        response = self.client.post("/admin-create-user/", {}, content_type="application/json")
        self.assertEqual(response.status_code, 404)
