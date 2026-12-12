FROM maven:3.10.2-eclipse-temurin-25 AS build
WORKDIR /src
COPY backend/pom.xml .
RUN mvn -B dependency:go-offline
COPY backend/src src
RUN mvn -B package -DskipTests

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 flowforge \
    && useradd --uid 10001 --gid 10001 --no-create-home flowforge
COPY --from=build /src/target/backend-0.0.1-SNAPSHOT.jar app.jar
USER flowforge
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
