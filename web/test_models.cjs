const { GoogleGenerativeAI } = require("@google/generative-ai");

const API_KEY = "AIzaSyDkwDyAZ4DeISbHfWeVdLNyT3KTZ8I8sC4";
fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`)
.then(r => r.json())
.then(d => console.log(d.models.filter(m => m.supportedGenerationMethods.includes("generateContent")).map(m => m.name)));
