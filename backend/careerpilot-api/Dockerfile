FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /workspace
COPY pom.xml .
RUN mvn -B -DskipTests dependency:go-offline
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre

WORKDIR /app
COPY --from=build /workspace/target/careerpilot-api-0.0.1-SNAPSHOT.jar /app/app.jar
RUN mkdir -p /app/uploads/resumes && chown -R 10001:0 /app
USER 10001:0

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
