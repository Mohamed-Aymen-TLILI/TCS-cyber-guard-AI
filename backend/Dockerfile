FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:21-jre-noble
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng tesseract-ocr-fra tesseract-ocr-deu tesseract-ocr-ita libtesseract-dev libleptonica-dev libgomp1 fontconfig curl && rm -rf /var/lib/apt/lists/*
RUN useradd --create-home --uid 10001 shield
WORKDIR /app
COPY --from=build /app/target/cyber-guard-ai-0.1.0.jar app.jar
USER shield
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=65 -Djava.awt.headless=true"
ENV TESSDATA_PREFIX=/usr/share/tesseract-ocr/5/tessdata
EXPOSE 8080
HEALTHCHECK --interval=20s --start-period=40s CMD curl --fail --silent http://localhost:8080/api/health || exit 1
ENTRYPOINT ["java","-jar","app.jar"]
