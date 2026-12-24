"""Create PlacementAI profile, job, practice, interview, and roadmap tables.

Revision ID: 20261210_0001
Revises:
"""
from alembic import op
import sqlalchemy as sa

revision = "20261210_0001"
down_revision = None
branch_labels = None
depends_on = None


def _tables():
    return set(sa.inspect(op.get_bind()).get_table_names())


def _add_user_column(name, column):
    columns = {col["name"] for col in sa.inspect(op.get_bind()).get_columns("users")}
    if name not in columns:
        op.add_column("users", column)


def upgrade():
    if "users" not in _tables():
        op.create_table(
            "users",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("name", sa.String(120), nullable=False),
            sa.Column("email", sa.String(255), nullable=False),
            sa.Column("hashed_password", sa.String(255), nullable=False),
            sa.Column("preferred_location", sa.String(160), nullable=False, server_default="India"),
            sa.Column("target_role", sa.String(160), nullable=False, server_default="Software Engineer"),
            sa.Column("graduation_year", sa.Integer(), nullable=True),
            sa.Column("skills", sa.JSON(), nullable=False, server_default="[]"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )
        op.create_index("ix_users_id", "users", ["id"])
        op.create_index("ix_users_email", "users", ["email"], unique=True)
    else:
        _add_user_column("preferred_location", sa.Column("preferred_location", sa.String(160), nullable=False, server_default="India"))
        _add_user_column("target_role", sa.Column("target_role", sa.String(160), nullable=False, server_default="Software Engineer"))
        _add_user_column("graduation_year", sa.Column("graduation_year", sa.Integer(), nullable=True))
        _add_user_column("skills", sa.Column("skills", sa.JSON(), nullable=False, server_default="[]"))

    tables = _tables()
    if "saved_jobs" not in tables:
        op.create_table("saved_jobs", sa.Column("id", sa.Integer(), primary_key=True), sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("source", sa.String(40), nullable=False), sa.Column("external_id", sa.String(160)), sa.Column("title", sa.String(240), nullable=False), sa.Column("company", sa.String(200), nullable=False), sa.Column("location", sa.String(200), nullable=False, server_default="Not specified"), sa.Column("job_url", sa.Text(), nullable=False), sa.Column("status", sa.String(24), nullable=False, server_default="saved"), sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()), sa.UniqueConstraint("user_id", "job_url", name="uq_saved_job_user_url"))
        op.create_index("ix_saved_jobs_user_id", "saved_jobs", ["user_id"])
    if "interview_sessions" not in tables:
        op.create_table("interview_sessions", sa.Column("id", sa.Integer(), primary_key=True), sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("target_role", sa.String(160), nullable=False), sa.Column("interview_type", sa.String(32), nullable=False), sa.Column("status", sa.String(24), nullable=False, server_default="active"), sa.Column("turns", sa.JSON(), nullable=False, server_default="[]"), sa.Column("started_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()), sa.Column("finished_at", sa.DateTime(timezone=True)))
        op.create_index("ix_interview_sessions_user_id", "interview_sessions", ["user_id"])
    if "practice_activities" not in tables:
        op.create_table("practice_activities", sa.Column("id", sa.Integer(), primary_key=True), sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("activity_key", sa.String(180), nullable=False), sa.Column("activity_type", sa.String(32), nullable=False), sa.Column("title", sa.String(240), nullable=False), sa.Column("metadata_json", sa.JSON(), nullable=False, server_default="{}"), sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()), sa.UniqueConstraint("user_id", "activity_key", name="uq_practice_user_key"))
        op.create_index("ix_practice_activities_user_id", "practice_activities", ["user_id"])
    if "roadmap_plans" not in tables:
        op.create_table("roadmap_plans", sa.Column("id", sa.Integer(), primary_key=True), sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False), sa.Column("target_role", sa.String(160), nullable=False), sa.Column("weeks", sa.Integer(), nullable=False), sa.Column("hours_per_week", sa.Integer(), nullable=False), sa.Column("plan_json", sa.JSON(), nullable=False), sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()))
        op.create_index("ix_roadmap_plans_user_id", "roadmap_plans", ["user_id"])


def downgrade():
    op.drop_table("roadmap_plans")
    op.drop_table("practice_activities")
    op.drop_table("interview_sessions")
    op.drop_table("saved_jobs")
    for column in ("skills", "graduation_year", "target_role", "preferred_location"):
        op.drop_column("users", column)
