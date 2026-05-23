
import { GoogleGenAI } from "@google/genai";
import { Member, Expense, MealEntry } from "../types";

export const analyzeMessData = async (
  members: Member[],
  expenses: Expense[],
  meals: MealEntry[],
  mealRate: string
) => {
  // Use process.env.API_KEY directly as per guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    Act as a professional financial auditor and mess manager. 
    Analyze the following mess data:
    
    Members: ${JSON.stringify(members)}
    Expenses: ${JSON.stringify(expenses)}
    Meal Entries: ${JSON.stringify(meals)}
    Current Meal Rate: ${mealRate}
    
    Provide a professional summary in Markdown including:
    1. A quick "Financial Health" score (1-10).
    2. Observations on spending patterns (e.g., are utilities high? is the bazaar cost efficient?).
    3. 3-4 Actionable tips to reduce the meal rate.
    4. Predictions for the next week's budget.
    
    Keep it concise, friendly, and data-driven.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.95,
      }
    });
    
    // Using response.text property as per guidelines
    return response.text;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "I couldn't analyze the data right now. Please check your connection or try again later.";
  }
};
