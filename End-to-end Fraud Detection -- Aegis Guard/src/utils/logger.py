import logging

def get_logger():
    logging.basicConfig(
        filename="aegis_guard.log",
        level=logging.INFO,
        format="%(asctime)s - %(levelname)s - %(message)s"
    )
    return logging.getLogger()