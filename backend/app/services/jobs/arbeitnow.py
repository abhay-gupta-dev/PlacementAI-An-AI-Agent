from app.services.jobs.base import job_record


def normalize(item: dict) -> dict | None:
    return job_record(id=item.get("slug"), title=item.get("title"), company=item.get("company_name"),
                      location=item.get("location"), description=item.get("description"),
                      url=item.get("url"), employment=item.get("job_types"), date=item.get("created_at"),
                      provider="Arbeitnow", remote=item.get("remote") if isinstance(item.get("remote"), bool) else None)
