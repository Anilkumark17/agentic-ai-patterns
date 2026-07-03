// Fake Job Detection using Prompt Chaining (LangChain + Groq + Tavily)

const { ChatGroq } = require("@langchain/groq");
const { PromptTemplate } = require("@langchain/core/prompts");
const { tavily } = require("@tavily/core");

const llm = new ChatGroq({
  model: "llama3-8b-8192",
  apiKey: process.env.GROQ_API_KEY,
  temperature: 0,
});

const tvly = tavily({
  apiKey: process.env.TAVILY_API_KEY,
});


const fakeJobDetectionPipeline = async (req, res) => {
  try {
    const { jobDescription } = req.body;

    if (!jobDescription || jobDescription.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Job Description is required.",
      });
    }

    console.log("\n Step 1 : Extracting Company Name...");

    const companyName = await companyNameExtractor(jobDescription);

    console.log("Company :", companyName);

    if (companyName === "NOT_FOUND") {
      return res.status(200).json({
        success: true,
        companyName: null,
        analysis: {
          companyExists: false,
          riskScore: 80,
          recommendation: "High Risk",
          summary:
            "No company name was found in the job description.",
        },
      });
    }

    console.log("\n Step 2 : Searching Company...");

    const searchResults = await searchCompany(companyName);

    console.log("\n Step 3 : Analyzing Results...");

    const analysis = await resultAnalyzer(
      jobDescription,
      companyName,
      searchResults
    );

    return res.status(200).json({
      success: true,
      companyName,
      analysis,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



const companyNameExtractor = async (jobDescription) => {
  try {
    const prompt = PromptTemplate.fromTemplate(`
You are an expert information extraction assistant.

Extract ONLY the company name from the following job description.

Rules:
- Return only the company name.
- If no company name exists, return ONLY:
NOT_FOUND

Job Description:
{jobDescription}
`);

    const chain = prompt.pipe(llm);

    const response = await chain.invoke({
      jobDescription,
    });

    return response.content.trim();
  } catch (error) {
    console.error(error);
    throw error;
  }
};


const searchCompany = async (companyName) => {
  try {
    const response = await tvly.search(companyName, {
      max_results: 5,
      include_news: false,
      searchDepth: "advanced",
    });

    return response.results || [];
  } catch (error) {
    console.error(error);
    throw error;
  }
};



const resultAnalyzer = async (
  jobDescription,
  companyName,
  searchResults
) => {
  try {
    const formattedSearchResults = searchResults
      .map(
        (item, index) => `
Result ${index + 1}

Title: ${item.title}

URL: ${item.url}

Content:
${item.content}
`
      )
      .join("\n---------------------------------\n");

    const prompt = PromptTemplate.fromTemplate(`
You are an AI Job Fraud Detection Assistant.

Your task is to determine whether the job posting is legitimate.

Job Description

{jobDescription}

------------------------------------------------

Company Name

{companyName}

------------------------------------------------

Search Results

{searchResults}

------------------------------------------------

Analyze the following:

1. Does the company exist?
2. Is there an official website?
3. Is there a LinkedIn page?
4. Does the role match the company's business?
5. Any scam reports?
6. Any suspicious claims?
7. Is the salary unrealistic?
8. Is money requested from applicants?
9. Is the job description professionally written?
10. Overall fraud risk.

Return ONLY valid JSON.

{
  "companyExists": true,
  "companyConfidence": 95,
  "officialWebsite": true,
  "linkedinFound": true,
  "roleMatchesCompany": true,
  "roleConfidence": 90,
  "riskScore": 15,
  "recommendation": "Safe to Apply",
  "redFlags": [],
  "positiveSignals": [],
  "summary": ""
}
`);

    const chain = prompt.pipe(llm);

    const response = await chain.invoke({
      jobDescription,
      companyName,
      searchResults: formattedSearchResults,
    });

    const content = response.content.trim();

    try {
      return JSON.parse(content);
    } catch (err) {
      return {
        rawResponse: content,
      };
    }
  } catch (error) {
    console.error(error);
    throw error;
  }
};

module.exports = {
  fakeJobDetectionPipeline,
};