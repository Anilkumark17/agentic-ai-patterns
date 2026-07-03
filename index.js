const express = require('express');
const PromptChainRouter = require('./src/prompt-chaining/route');
const app = express();
const PORT = 3000;

require('dotenv').config();

app.use(express.json());
app.use('/api/prompt-chaining', PromptChainRouter);
app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});


