from time import monotonic

def wait_until(page, expression, timeout=14000):
    """Poll with the automation API so the UI can keep its strict script policy."""
    limit = monotonic() + timeout / 1000
    while not page.evaluate('Boolean(' + expression + ')'):
        if monotonic() > limit:
            raise TimeoutError(expression)
        page.wait_for_timeout(35)
