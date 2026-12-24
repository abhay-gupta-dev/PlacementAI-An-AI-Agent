from app.services.jobs.base import job_record


def normalize(item: dict) -> dict | None:
    return job_record(id=item.get("id"), title=item.get("jobTitle"), company=item.get("companyName"),
                      location=item.get("jobGeo"), description=item.get("jobDescription") or item.get("jobExcerpt"),
                      url=item.get("url"), employment=item.get("jobTypeSlugs") or item.get("jobType"),
                      date=item.get("pubDate"), provider="Jobicy", remote=True, level=item.get("jobLevel"))
