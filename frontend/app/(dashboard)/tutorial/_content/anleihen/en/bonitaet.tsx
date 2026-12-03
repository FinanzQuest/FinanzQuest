import type { LessonDef } from "../../../_engine/types"
import { SpreadBars } from "../diagrams"

export const bonitaet: LessonDef = {
	id: "anleihen.bonitaet",
	title: "Credit quality",
	steps: [
		{
			type: "card",
			title: "Will the borrower pay?",
			body: "Credit quality (creditworthiness) means: how reliably can the issuer pay interest and repay the bond? The risk that it doesn't pay is called default risk. Rating agencies such as S&P, Moody's and Fitch assess it with letter grades.",
		},
		{
			type: "card",
			title: "From AAA to D",
			body: "AAA is the top grade, followed by AA, A and BBB. AAA to BBB is called investment grade. Below that (BB, B, CCC), high yield begins: these are also known as junk bonds. D means the issuer has already defaulted.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Sort the ratings from safe to risky.",
				items: ["AAA", "A", "BBB", "BB", "CCC"],
				explanation:
					"AAA is the safest. From BB, high yield begins, with a much higher default risk.",
			},
		},
		{
			type: "card",
			title: "Risk costs a premium",
			body: "Riskier borrowers have to offer higher interest: a risk premium, also called the spread. So you are paid for the default risk. But a high yield is often just a sign of high risk, not a gift.",
			diagram: <SpreadBars />,
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question:
					"A corporate bond offers a 9% yield, while comparable government bonds offer 3%. What is the most likely explanation?",
				options: [
					"The company is especially safe",
					"The market demands a premium for a high default risk",
					"The face value is higher",
					"The maturity is infinite",
				],
				correct: 1,
				explanation:
					"A high bond yield is usually the reward for a higher default risk.",
			},
		},
		{
			type: "card",
			title: "Government or company",
			body: "Government bonds from countries like Germany are considered very safe, because the government can raise taxes. Corporate bonds pay more but have a higher default risk. Governments can go bankrupt too, as Greece showed in 2012.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"All government bonds are about as safe as German federal bonds (Bundesanleihen).",
				correct: false,
				explanation:
					"Credit quality varies a lot from country to country. Germany is AAA; other countries have much worse ratings or have already defaulted.",
			},
		},
		{
			type: "card",
			title: "Protection from inflation",
			body: "A fixed interest rate loses purchasing power when prices rise. Inflation-linked bonds tie the face value and interest to inflation. They protect against unexpectedly high inflation, but have price swings of their own.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which bond fits which description?",
				pairs: [
					{ left: "German federal bond", right: "Very safe, low yield" },
					{
						left: "High-yield bond",
						right: "High yield, high default risk",
					},
					{
						left: "Inflation-linked bond",
						right: "Face value is adjusted for inflation",
					},
				],
				explanation:
					"Safety, risk premium and inflation protection are three different features that can be combined.",
			},
		},
	],
}
