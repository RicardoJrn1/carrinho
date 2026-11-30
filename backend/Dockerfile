# Imagem do backend para alojamento com Docker (ex.: Render).
# Etapa 1 — compilar com Maven e Java 21
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# Etapa 2 — correr só com o Java (imagem mais pequena)
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/carrinho-api-0.1.0.jar app.jar

ENV SPRING_PROFILES_ACTIVE=prod
# Ajustado para planos grátis com ~512 MB de memória:
#  - MaxRAMPercentage: o Java usa no máximo 70% da memória do contentor
#  - SerialGC + TieredStopAtLevel=1: menos memória e arranque mais rápido
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -XX:+ExitOnOutOfMemoryError"

# A plataforma define a porta na variável PORT (o application.yml já a usa).
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
