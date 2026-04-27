# Al Doilea Creier Politic

Agent AI personal pentru Romania: memorie, surse, rationament si verificare.

Mai putin oracol, mai mult cabinet personal de analiza.

## Ce face v0

- ruleaza local, gratuit, fara dependinte npm
- ofera un chat cu personalitate politica/civica
- salveaza memoria in `data/memory.json`
- salveaza profilul utilizatorului in `data/profile.json`
- importa documente `.txt` si `.md` in biblioteca locala de surse
- are moduri de lucru: briefing, fact-check, moral compass, strateg, critic, writer, meeting prep, memory
- incearca sa foloseasca Ollama local daca este disponibil
- revine la un raspuns structurat local daca nu exista model AI pornit

## Rulare

```bash
npm run dev
```

Deschide apoi:

```text
http://localhost:4187
```

## Optional: model AI gratuit local

Agora poate folosi trei niveluri:

1. NVIDIA API Catalog / NIM, daca exista `NVIDIA_API_KEY`
2. Ollama local, daca ruleaza pe calculator
3. `local-fallback`, daca niciun model generativ nu este disponibil

## Optional: NVIDIA Qwen prin API key

NVIDIA ofera API OpenAI-compatible la:

```text
https://integrate.api.nvidia.com/v1
```

Endpointul folosit de Agora este:

```text
POST /chat/completions
```

Configurare:

1. Copiaza `.env.example` in `.env`
2. Completeaza:

```env
NVIDIA_API_KEY=nvapi-...
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=qwen/qwen3-next-80b-a3b-instruct
```

3. Porneste din nou aplicatia:

```bash
npm run dev
```

Nu lipi cheia API in chat sau in documente importate. Tine-o doar in `.env`.

Surse oficiale:

- NVIDIA API Catalog foloseste base URL `https://integrate.api.nvidia.com/v1`
- endpointul chat este OpenAI-compatible: `/v1/chat/completions`

## Optional: Ollama local

Instaleaza Ollama si ruleaza un model:

```bash
ollama run qwen2.5:7b
```

Agentul va incerca implicit:

```text
http://localhost:11434/api/chat
```

Agora alege automat un model instalat local. Ordinea preferata include `qwen2.5:7b`, `llama3.1:8b`, `llama3:latest`, `mistral:latest`, `phi3` si `tinyllama`.

Poti forta un model cu:

```bash
set OLLAMA_MODEL=qwen2.5:7b
npm run dev
```

Statusul modelului este vizibil in interfata. Daca Ollama nu este pornit sau nu exista niciun model instalat, Agora foloseste automat `local-fallback`, adica o analiza structurata fara model generativ.

Pe Windows, instalarea tipica este:

1. Instaleaza Ollama de la `https://ollama.com/download`
2. Deschide un terminal nou
3. Ruleaza `ollama run qwen2.5:7b`
4. Porneste Agora cu `npm run dev`
5. Apasa `Refresh` langa statusul modelului in interfata

Modele locale utile:

- `qwen2.5:7b` - echilibru bun pentru romana si analiza
- `llama3.1:8b` - alternativa buna generala
- `mistral:7b` - rapid, dar poate fi mai slab pe romana

## Import de documente

Din interfata web poti importa fisiere:

- `.txt`
- `.md`

Textele sunt salvate local in `data/sources.json` si devin cautabile in conversatii. Cand intrebi ceva, Agora cauta in sursele locale si include fragmente relevante in analiza.

Exemple bune de documente:

- note de sedinta
- programe politice
- extrase de lege
- articole copiate manual
- rapoarte sau concluzii sintetizate
- declaratii publice transcrise

## Principii

- nu inventeaza fapte
- separa faptele de interpretari
- marcheaza incertitudinea
- nu ajuta la manipulare sau dezinformare
- critica idei, nu persoane
- pastreaza urme in memorie cand utilizatorul cere asta
