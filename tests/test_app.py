import unittest

from app import app


class BusSaathiSmokeTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health(self):
        response = self.client.get('/api/health')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['status'], 'ok')

    def test_state_contains_demo_fleet(self):
        response = self.client.get('/api/state')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertGreater(len(data['buses']), 0)
        self.assertIn('Nashik', data['cities'])

    def test_route_search(self):
        response = self.client.get('/api/search?from=Mumbai&to=Pune')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['path'][0], 'Mumbai')

    def test_depot_api_requires_role(self):
        response = self.client.get('/api/depot/summary')
        self.assertEqual(response.status_code, 403)

    def test_assistant_requires_a_question(self):
        response = self.client.post('/api/assistant', json={'question': ''})
        self.assertEqual(response.status_code, 400)


if __name__ == '__main__':
    unittest.main()
