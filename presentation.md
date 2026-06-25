---
marp: true
theme: default
paginate: true
backgroundColor: #f0f4f8
---

# 🚀 TerraPulse
## Inteligência Geoespacial Orbital
**Monitoramento Ambiental de Alta Frequência via Edge Computing**

**Curso:** FIAP 1TDS
**Equipe:**
- Nome do Aluno 1 - RM: XXXXXX
- Nome do Aluno 2 - RM: XXXXXX

---

# 🌍 O Cenário de Mercado (2026)

- **Crescimento:** A economia espacial global atingirá **$468.48 Bilhões** em 2026.
- **Redução de Custos:** Custos de lançamento caíram 95%. Satélites LEO custam ~$1.000/kg.
- **Oportunidade (Niche Market):** O gargalo atual não é enviar satélites, mas processar o alto volume de dados brutos.
- **A Solução:** Software *Downstream* focado em Analytics e Edge Computing para gerar insights acionáveis.

---

# ⚠️ O Problema

**A Dor das Agências Ambientais e Defesa Civil:**
- Telemetria tradicional é **pesada, bruta e lenta** (arquivos gigantescos).
- A baixa capacidade de processamento local impede ações imediatas contra incêndios e desmatamentos.
- Zonas rurais sem conectividade terrestre atrasam a coordenação das equipes de resposta.

---

# 💡 A Solução TerraPulse

**Integração de Dados e Eficiência:**
- **Fontes:** Ingestão de bandas multiespectrais do satélite **Amazonia-1 (INPE)** e camadas de uso do solo da **API MapBiomas**.
- **Edge Computing Simulado:** Processamos o índice de vegetação (NDVI) antes do envio.
- **Resultado:** O sistema dispara **apenas vetores de alerta leves** (KB) em vez de imagens pesadas (MB), acelerando a resposta e economizando banda.

---

# ⚙️ Especificações Funcionais

**Módulos do Sistema:**
1. **Geospatial Intelligence Map:** Mapa interativo exibindo camadas WMS do MapBiomas e limites de polígonos.
2. **Edge-Compute Alert Console:** Dashboard para gestão de alertas (Baixo a Crítico) e acionamento via D2D.
3. **Operational Resource Planner:** Painel analítico de tendências de umidade e NDVI.
4. **Intelligent AI Chat:** Assistente NLP integrado ao banco para consultas rápidas.

---

# 💻 Protótipo de Interface (UX/UI)

**Design System: Obsidian Orbit**
- Interface Glassmorphism de alta densidade voltada para controle e telemetria.

<div style="display: flex; justify-content: space-around; margin-top: 20px;">
  <img src="./docs/assets/stitch_hub.png" style="width: 45%; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);" />
  <img src="./docs/assets/stitch_transition.png" style="width: 45%; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);" />
</div>

*(Nota: As imagens acima são derivadas dos protótipos de alta fidelidade exportados do Google Stitch)*

---

# 🗄️ Modelo Lógico (Banco de Dados 3NF)

**Entidades Principais & Relacionamentos:**
- **Users** (1:N) **GeospatialAreas**: Usuários monitoram múltiplos setores.
- **GeospatialAreas** (1:N) **SatelliteTelemetry** & **AlertLogs**: Cada área recebe leituras e alertas.
- **SatelliteSensors** (1:N) **SatelliteTelemetry**: Metadados do sensor (ex: Câmera WFI).
- **Users** (1:N) **AIChatSessions** (1:N) **ChatMessages**: Histórico de uso da IA.

---

# 🗄️ Modelo Físico (PostgreSQL + PostGIS)

**Implementação Técnica:**
- Extensão **PostGIS** habilitada para armazenamento de polígonos:
  `GEOMETRY(Polygon, 4326)`
- **Otimização Espacial:**
  `CREATE INDEX idx_areas_geom ON GeospatialAreas USING GIST (polygon_coordinates);`
- **Integridade:** Uso de `ON DELETE CASCADE` para manter a integridade relacional.

---

# 🧠 Integração de Inteligência Artificial

**Dois Níveis de Atuação:**
1. **Visão Computacional Espacial:** Cálculo automático de `NDVI = (NIR - Red) / (NIR + Red)`.
2. **Orquestração NLP-to-SQL (TerraPulse Agent):**
  - Traduz perguntas em linguagem natural (ex: *"Quais alertas críticos em RO-07?"*) para consultas SQL complexas.
  - Retorna os dados do PostGIS em formato conversacional e sugere ações de mitigação.

---

# 🚀 Pitch e Demonstração

**Acesse nossa plataforma:**
- 🎥 **Vídeo Pitch (YouTube):** [Link do YouTube]
- 💻 **Repositório do Projeto:** Acesso restrito para avaliação FIAP.
- 📩 **Contato da Equipe:** equipe@terrapulse.com

**TerraPulse: Transformando dados orbitais em ações terrestres.**
