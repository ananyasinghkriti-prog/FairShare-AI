from pydantic import BaseModel, ConfigDict


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class HealthResponse(BaseModel):
    status: str
    app: str
    environment: str
    database: str
    supabase_configured: bool
    github_configured: bool
    tables: list[str]


class IntegrationStatus(BaseModel):
    name: str
    configured: bool
    message: str
