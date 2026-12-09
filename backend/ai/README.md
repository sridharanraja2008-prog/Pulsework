# General AI (`ai/`)

Standalone, general-purpose AI folder powered by `@google/genai` (`gemini-3.5-flash-lite`).

## Setup
```bash
cd ai
npm install
```

## Usage
Import in any Node.js script:
```js
import { askAI, getRecommendations } from './index.js';

const answer = await askAI('Explain microservices simply');
const tips = await getRecommendations('improving team productivity');
```

Or run directly from the terminal:
```bash
node index.js "Give me 3 productivity tips"
```
