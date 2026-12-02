# Imagem do backend para alojamento com Docker (ex.: Render).
# Etapa 1 — compilar com Maven e Java 21
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests
# Separa o jar em app + bibliotecas (necessário para a cache de classes da etapa 2)
RUN java -Djarmode=tools -jar target/carrinho-api-0.1.0.jar extract --destination /app/extracted

# Etapa 2 — correr só com o Java (imagem mais pequena)
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/extracted/ ./

# Ajustado para planos grátis com ~512 MB de memória e pouco processador:
#  - MaxRAMPercentage: o Java usa no máximo 70% da memória do contentor
#  - SerialGC + TieredStopAtLevel=1: menos memória e arranque mais rápido
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -XX:+ExitOnOutOfMemoryError"

# Cache de classes (CDS): arranca a app uma vez durante o build, só até ao fim do arranque,
# e guarda as classes já carregadas em app.jsa. Nos arranques seguintes (ex.: quando o
# servidor grátis acorda) o Java lê-as daí — o arranque fica ~35–50% mais rápido.
# O treino usa uma base de dados em memória (H2): não precisa do Neon nem dos segredos.
RUN java -XX:ArchiveClassesAtExit=app.jsa -Dspring.context.exit=onRefresh \
      -Dspring.profiles.active=dev -Dspring.datasource.url=jdbc:h2:mem:cds -Dspring.h2.console.enabled=false \
      -jar carrinho-api-0.1.0.jar

ENV SPRING_PROFILES_ACTIVE=prod

# A plataforma define a porta na variável PORT (o application.yml já a usa).
EXPOSE 8080
# Se a cache não servir (ex.: outra versão do Java), o Java ignora-a e arranca na mesma.
ENTRYPOINT ["java", "-XX:SharedArchiveFile=app.jsa", "-jar", "carrinho-api-0.1.0.jar"]
