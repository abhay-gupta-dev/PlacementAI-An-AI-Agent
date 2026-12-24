from app.services.jobs.base import job_record


def normalize(item: dict) -> dict | None:
    return job_record(id=item.get("id"), title=item.get("title"), company=item.get("company_name"),
                      location=item.get("candidate_required_location"), description=item.get("description"),
                      url=item.get("url"), employment=item.get("job_type"), date=item.get("publication_date"),
                      provider="Remotive", remote=True)
