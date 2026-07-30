FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY backend/.config backend/.config
COPY backend/src/KnowledgeBase.Api/KnowledgeBase.Api.csproj backend/src/KnowledgeBase.Api/
COPY backend/src/KnowledgeBase.Application/KnowledgeBase.Application.csproj backend/src/KnowledgeBase.Application/
COPY backend/src/KnowledgeBase.Domain/KnowledgeBase.Domain.csproj backend/src/KnowledgeBase.Domain/
COPY backend/src/KnowledgeBase.Infrastructure/KnowledgeBase.Infrastructure.csproj backend/src/KnowledgeBase.Infrastructure/
RUN dotnet restore backend/src/KnowledgeBase.Api/KnowledgeBase.Api.csproj
COPY backend/src backend/src
RUN dotnet publish backend/src/KnowledgeBase.Api/KnowledgeBase.Api.csproj -c Release --no-restore -o /out/api
WORKDIR /src/backend
RUN dotnet tool restore
RUN dotnet tool run dotnet-ef migrations bundle --project src/KnowledgeBase.Infrastructure/KnowledgeBase.Infrastructure.csproj --startup-project src/KnowledgeBase.Api/KnowledgeBase.Api.csproj --configuration Release --no-build -o /out/migrate/efbundle

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgssapi-krb5-2 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /out/api .
COPY --from=build /out/migrate/efbundle .
RUN mkdir -p /data/attachments && chown -R app:app /data /app && chmod +x /app/efbundle
USER app
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "KnowledgeBase.Api.dll"]
