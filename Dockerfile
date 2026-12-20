FROM node:22-bookworm-slim AS web
WORKDIR /src
COPY Client/package*.json ./
RUN npm ci --no-audit --no-fund
COPY Client/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:8.0-bookworm-slim AS api
WORKDIR /src
COPY Server/FinalProjectRina.Server.csproj ./
RUN dotnet restore
COPY Server/ ./
RUN dotnet publish --no-restore -c Release -o /out
COPY --from=web /src/dist/ /out/wwwroot/

FROM mcr.microsoft.com/dotnet/aspnet:8.0-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3-venv ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY Server/AI_Service/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/ai && /opt/ai/bin/pip install --no-cache-dir -r /tmp/requirements.txt
COPY --from=api /out/ ./
COPY Server/AI_Service/app.py AI_Service/app.py
COPY start.sh /app/start.sh
ENV PythonService__Url=http://127.0.0.1:5001
ENV PORT=10000
USER app
EXPOSE 10000
ENTRYPOINT ["/bin/bash", "/app/start.sh"]
