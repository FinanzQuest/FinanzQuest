import type { LessonDef } from "../../../_engine/types"

export const wasIstKrypto: LessonDef = {
	id: "krypto.was-ist-krypto",
	title: "What are cryptocurrencies?",
	steps: [
		{
			type: "card",
			title: "Digital money without a central authority",
			body: "Cryptocurrencies are digital units that exist only as entries in a computer network. No central bank issues them. The best-known example is Bitcoin, launched in 2009.",
		},
		{
			type: "card",
			title: "The blockchain",
			body: "All transactions are collected in blocks and linked into a chain, the blockchain. Many computers in the network store the same chain and check new entries against each other. This makes it very hard to change old blocks after the fact.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question:
					"Put the simplified steps of a transfer into the correct order.",
				items: [
					"You start a transaction",
					"The network checks it",
					"It is added to a block",
					"The block is appended to the chain",
				],
				explanation:
					"Transactions are collected, checked, bundled into a block and then permanently appended to the chain.",
			},
		},
		{
			type: "card",
			title: "Limited supply",
			body: "Bitcoin's total supply is fixed at 21 million units. New units are created by fixed rules, not by the decision of an institution. Many see this as protection against the loss of money's value. Whether that supports the price is an open question, though.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement: "Bitcoin is issued and controlled by a central bank.",
				correct: false,
				explanation:
					"Bitcoin is decentralized and runs on fixed software rules. No central bank and no single company controls the network.",
			},
		},
		{
			type: "card",
			title: "More than Bitcoin",
			body: "There are thousands of other cryptocurrencies. Ethereum, for example, also allows small programs called smart contracts. Many other coins are barely used and have only a small market size.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match the terms.",
				pairs: [
					{
						left: "Blockchain",
						right: "Shared, linked list of transactions",
					},
					{ left: "Bitcoin", right: "First and best-known cryptocurrency" },
					{
						left: "Smart contract",
						right: "Program that runs on the blockchain",
					},
				],
				explanation:
					"The blockchain is the technology, Bitcoin is one use of it, and smart contracts are an extension on networks like Ethereum.",
			},
		},
		{
			type: "card",
			title: "Not legal tender",
			body: "The euro is legal tender, Bitcoin is not. Its value comes only from the fact that others are willing to pay for it. That sets it apart from stocks, which are shares in a company that earns profits.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What mainly determines the price of a cryptocurrency?",
				options: [
					"Guaranteed interest",
					"Supply and demand in the market",
					"A rate set by the central bank",
					"Profit distributions",
				],
				correct: 1,
				explanation:
					"Cryptocurrencies pay no interest or dividends. The price depends on what buyers are willing to pay.",
			},
		},
	],
}
