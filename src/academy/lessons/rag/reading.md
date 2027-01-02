This lesson assumes no background in AI. It explains a language model, then retrieval and memory, and only then how they are attacked. It builds on the idea from the prompt injection lesson that a model does not reliably separate instructions from data.

## Start from zero
A **language model (LLM)** is a program trained on a very large amount of text to predict the next **token**, a word or a piece of a word. The text you give it is the **prompt**. What it can see while answering is the **context window**. Your private files are not inside the model, so without help it may invent a plausible answer.

**RAG (Retrieval Augmented Generation)** means search first, then answer. It is like an open book exam. The analogy breaks in one place: a student can judge whether a page looks forged, while the system hands the model whatever ranks closest.

## How retrieval works
1. Documents are cut into short **chunks**.
2. An **embedding model** turns each chunk into a **vector**, a list of numbers. Texts with similar meaning get vectors that point in similar directions.
3. The vectors, the text and details such as the author go into a **vector database**.
4. A question is turned into a vector with the same model.
5. The database returns the *k* closest chunks, often by **cosine similarity**: the dot product divided by the two lengths. 1 means the same direction, 0 means unrelated.
6. The program puts those chunks and the question into the prompt.

**Memory** is the same idea applied to you: the application stores notes and puts some of them back into later prompts.

## Where it breaks
- **Knowledge poisoning.** Anyone who can write to a searched source can try to plant a passage. It must be retrieved for the target question and then steer the answer. In the experiments of PoisonedRAG, five texts per target question in a database of millions of texts reached about 90 % attack success. That is a result for their setups, not a constant.
- **Memory poisoning.** A hostile note stored once is read again later.
- **Leakage across permissions.** A search that reads everything answers from files the user may not open.
- **Embeddings are not encryption.** Research has recovered much of the original text from embeddings.

## Defences and their limits
- Limit and log who can write to the sources. This does not help against public web content.
- Filter by the asking user's rights **inside retrieval**. An instruction to the model is not an access control.
- Keep each customer's data separate.
- Show sources with author and date. People often skip them.
- Take critical values (accounts, prices, permissions) from an official record with ordinary code.
- Filter suspicious text. It reduces risk and can be bypassed.

In an engineering team, the same applies to an assistant that searches design notes: a changed constraint file or an old errata page can become a confident wrong answer.

## References
- [Lewis et al.: Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401)
- [PoisonedRAG](https://arxiv.org/abs/2402.07867)
- [Morris et al.: Text Embeddings Reveal (Almost) As Much As Text](https://arxiv.org/abs/2310.06816)
- [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/)

## Exercise
Work on paper.

1. A question has the vector (1, 0). Chunk A is (0.8, 0.6), chunk B is (0, 1), chunk C is (0.96, 0.28). All have length 1. Which two are returned for k = 2?
2. Chunk C was added yesterday by an unknown author and gives a new bank account. Name two checks that should stop the assistant from using it for a payment.
3. An intern asks the assistant about salaries. Where do you block it?

## Solution
1. The cosine similarities are 0.8, 0 and 0.96, so C and then A.
2. The account comes from the official supplier record through code, and new or unreviewed documents are not trusted for payments. A person approves the change of account.
3. In retrieval: the search returns only chunks the intern is allowed to open.
