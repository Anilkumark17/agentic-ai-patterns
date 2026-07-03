const express = require('express');
const { fakeJobDetectionPipeline } = require('./promptChain.controller');

const PromptChainRouter = express.Router();
PromptChainRouter.post('/fake-job-detection', fakeJobDetectionPipeline);

module.exports = PromptChainRouter;
