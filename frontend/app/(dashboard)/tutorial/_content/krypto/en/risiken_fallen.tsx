import type { LessonDef } from "../../../_engine/types"

export const risikenFallen: LessonDef = {
	id: "krypto.risiken-fallen",
	title: "Risks & traps",
	steps: [
		{
			type: "card",
			title: "No cash flow, no intrinsic value",
			body: "A stock gives you a share in profits, a bond pays interest. Most cryptocurrencies pay nothing. You only profit if someone later pays more than you did. That makes them hard to value.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Which investment has which source of income?",
				pairs: [
					{ left: "Stock", right: "Dividends and company profits" },
					{ left: "Bond", right: "Interest payments" },
					{ left: "Bitcoin", right: "No ongoing payments" },
				],
				explanation:
					"Bitcoin generates no ongoing income. Returns come only from price changes.",
			},
		},
		{
			type: "card",
			title: "Fraud and rug pulls",
			body: "In a rug pull, the creators of a new coin sell their holdings and disappear, and the price collapses. Other tricks include fake websites, fake promises of profit and messages from supposed advisers. There are no quick, safe profits.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What is a typical warning sign of fraud?",
				options: [
					"A detailed risk disclosure",
					"Guaranteed high returns in a short time",
					"An independent audit",
					"A project that has existed for a long time",
				],
				correct: 1,
				explanation:
					"Guaranteed high profits are not credible, because every return comes with risk.",
			},
		},
		{
			type: "card",
			title: "Custody: you are your own vault",
			body: "Coins are held either at an exchange or in your own wallet. At an exchange you carry its default risk, as with the collapse of FTX in 2022. In your own wallet you alone are responsible: if the access key is lost, the money is usually gone for good.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If you lose your wallet's private key, a bank can get your funds back for you.",
				correct: false,
				explanation:
					"No central body can restore access. Without the key, the coins are usually lost.",
			},
		},
		{
			type: "card",
			title: "Regulation and deposit guarantee",
			body: "The rules for crypto assets are still changing in many countries. In the EU, for example, the MiCA regulation applies. Unlike bank deposits, coins usually have no statutory deposit guarantee.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which statement about crypto holdings is correct?",
				options: [
					"They are legally protected up to €100,000 like bank deposits",
					"They usually have no government deposit guarantee",
					"They are always tax-free",
					"They are insured against price losses",
				],
				correct: 1,
				explanation:
					"A statutory deposit guarantee like the one for bank accounts usually does not exist for crypto assets.",
			},
		},
		{
			type: "card",
			title: "Only money you can afford to lose",
			body: "Because of the extreme risks, the rule is: only put in money whose total loss you can handle. Never your emergency fund, never money you will need soon, never borrowed money. If you invest at all, keep the share small next to a broadly diversified base.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "Which money may at most go into risky crypto investments?",
				options: [
					"The emergency fund",
					"Money from a loan",
					"Money whose total loss you could handle",
					"Next month's rent",
				],
				correct: 2,
				explanation:
					"A total loss is possible. It must not put your life plans at risk.",
			},
		},
		{
			type: "card",
			title: "Check before every step",
			body: "Helpful questions: Do I understand what I am buying? Who holds it? Who is promising me something here, and why? If you cannot answer a question, stay away.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A big price rise over the last few weeks proves that a coin is safe.",
				correct: false,
				explanation:
					"Past price gains say nothing about safety. Fraudulent projects can also rise sharply for a while.",
			},
		},
	],
}
