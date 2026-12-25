import unittest
from types import SimpleNamespace

from app.services.agents.career_resources import requested_resources, resource_links
from app.services.assistant_documents import retrieve


class CareerResourcesTests(unittest.TestCase):
    def test_placement_websites_have_direct_links(self):
        links = requested_resources("Which websites can I use to find fresher jobs and internships?")
        self.assertTrue(any(link["name"] == "Unstop" for link in links))
        self.assertTrue(all(link["url"].startswith("https://") for link in links))
        self.assertTrue(all(link["kind"] != "channel" for link in links))

    def test_channels_and_unknown_topics(self):
        links = requested_resources("Suggest YouTube channels for DSA interviews")
        self.assertTrue(any(link["name"] == "take U forward" for link in links))
        self.assertTrue(any(link["kind"] == "search" for link in resource_links("quantum optics", "channel")))
        self.assertEqual(requested_resources("Explain a stack"), [])

    def test_general_resume_review_retrieves_document(self):
        doc = SimpleNamespace(id=1, name="resume.pdf", chunks=["Education and projects", "Python experience"])
        self.assertTrue(retrieve("Review my resume", [doc]))
