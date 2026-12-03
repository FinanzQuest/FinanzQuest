import type { LessonDef } from "../../../_engine/types"

export const blockchainTechnik: LessonDef = {
	id: "krypto-vertiefung.blockchain-technik",
	title: "Blockchain technology",
	steps: [
		{
			type: "card",
			title: "What's inside a block?",
			body: "A block contains a list of transactions, a timestamp and the hash of the previous block. A hash is a digital fingerprint: if even a single character of the data changes, the hash changes completely.",
		},
		{
			type: "card",
			title: "Why the chain holds",
			body: "Because every block contains the hash of its predecessor, changing an old block would invalidate all later hashes. To forge anything, you would have to recompute the entire chain that follows and convince the network.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"If you change an old transaction, the hashes of the later blocks stay valid.",
				correct: false,
				explanation:
					"The hash of the changed block changes, so the reference in the next block no longer matches.",
			},
		},
		{
			type: "card",
			title: "Consensus without a boss",
			body: "Who gets to append the next block? In Bitcoin, computers (miners) solve computational puzzles for this, which is called proof of work. It uses a lot of electricity. Other networks use proof of stake: participants lock up coins as a deposit and are chosen at random.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "match",
				question: "Match each term to its description.",
				pairs: [
					{
						left: "Proof of work",
						right: "Computing effort secures the network",
					},
					{
						left: "Proof of stake",
						right: "Locked-up coins serve as a deposit",
					},
					{ left: "Hash", right: "Digital fingerprint of data" },
				],
				explanation:
					"Both methods are meant to make fraud expensive, just in different ways.",
			},
		},
		{
			type: "card",
			title: "Wallet and keys",
			body: "A wallet doesn't store the coins themselves, but keys. The public key (or the address derived from it) is like an account number that you can share. The private key is like the signature you use to spend coins. It must never be shared.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "mc",
				question: "What can someone do who knows your private key?",
				options: [
					"Only view the balance",
					"Control the associated coins",
					"Nothing, it's just decoration",
					"Reverse transactions",
				],
				correct: 1,
				explanation:
					"The private key gives full control. That's why it must be kept secret and stored safely.",
			},
		},
		{
			type: "card",
			title: "Final, even when you make a mistake",
			body: "Confirmed transactions can't be reversed. A mistyped address, or a scam that gets you to send a payment, usually can't be fixed. There is no bank you can call.",
		},
		{
			type: "exercise",
			exercise: {
				kind: "true_false",
				statement:
					"A transfer to a wrong address can usually be easily reversed.",
				correct: false,
				explanation:
					"Blockchain transactions are final. There is no central body that handles chargebacks.",
			},
		},
		{
			type: "exercise",
			exercise: {
				kind: "order",
				question: "Put the path of a transaction in order.",
				items: [
					"You sign with your private key",
					"The transaction is sent to the network",
					"Participants check the signature and balance",
					"A new block containing it is appended",
				],
				explanation:
					"Signing, broadcasting, verification and inclusion in a block make up the typical process.",
			},
		},
	],
}
