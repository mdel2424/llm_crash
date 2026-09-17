(function (global) {
  "use strict";

  // The reading path introduces each idea before its diagnostic experiment.
  // All diagram text is illustrative; computed results live in the experiments.
  const guides = {
    overview: {
      lead: "Start with “the cat sat on the …”. Follow how a model continues it, then build up to training and modern LLM systems.",
      connection: "Begin with generation: what a model does with the text you give it. We will open up its internal machinery in lessons 2–5, then study how it learns and how modern systems extend it.",
      heading: "The task: continue this text",
      body: "A language model assigns probabilities to possible continuations of text. A large language model (LLM) learns this ability using a neural network with many adjustable numbers. For the decoder-style models in this course, generating a reply means repeating one operation: predict the next token, a piece of text such as a word or part of a word.",
      flow: [
        ["Read the context", "the cat sat on the …", "The context is the sequence the model has received so far."],
        ["Predict a next token", "mat · floor · sofa · …", "Compute a probability for every token in the vocabulary."],
        ["Choose, append, repeat", "the cat sat on the mat …", "After choosing “mat”, the longer context becomes the next input."],
      ],
      caption: "Illustrative continuations: “mat” is our chosen example, not a result from a trained model. A reply grows one token at a time until a stopping condition is reached.",
      concepts: [
        ["What is learned, and what is computed?", "The network’s weights are the stored numbers that determine how it transforms an input. Training adjusts those weights using examples. Inference means using the resulting model: ordinary generation holds the weights fixed and computes fresh internal values, called activations, for the current context."],
        ["Why can the answer change?", "Adding a word changes the input to the same learned function. Its activations and next-token probabilities can therefore change without a training step. Keep this distinction in mind: a model can use a fact in its prompt without storing that fact in its weights."],
      ],
      terms: [
        ["Token", "One item from a tokenizer’s vocabulary. A token can represent a word, a fragment, punctuation or bytes."],
        ["Context", "The tokens available to the model for this prediction, including any instructions and earlier conversation that were supplied."],
        ["Weights / activations", "Weights are learned parameters; activations are the temporary values computed from an input and those parameters."],
      ],
      deeper: ["How can next-token prediction produce a whole explanation?", "A useful continuation can depend on facts, grammar and relationships many tokens earlier. Training rewards predictions that use those relationships. Repeating the prediction step can produce long, structured answers, but a likely continuation is not a guarantee of truth. We will distinguish the training objective from the capabilities and reliability it produces."],
      experiment: "Now compare two contexts in a miniature model: “the cat sat on the” and “the cat sat on the mat”. Watch which values change. Its weights are untrained, so use the experiment to follow the computation rather than judge its language ability.",
      next: "Next, we need to make this text usable by a neural network: split it into tokens, assign IDs and look up vectors.",
    },
    vectors: {
      lead: "A neural network works with numbers. Follow the path from a piece of text to a vector, then explore how vectors are compared.",
      connection: "We now have the prediction loop: read a context, predict a token, append it. The first step inside that loop is to represent the text numerically.",
      heading: "From “cat” to a list of numbers",
      body: "A tokenizer splits text into pieces and looks up each piece’s integer ID in a vocabulary. An embedding table then uses that ID to retrieve a learned vector: a list of numerical features. The ID is an address; nearby IDs do not imply similar meanings. The vector is the representation the network can compute with.",
      flow: [
        ["Split the text", "the | cat | sat | on | the", "Our teaching tokenizer uses words and punctuation. Real token boundaries often split words."],
        ["Look up each ID", "“cat” → vocabulary index", "The same token starts with the same embedding wherever it appears."],
        ["Retrieve a vector", "index → [x₁, x₂, …, x_d]", "Each token becomes d numbers. Position information is also needed to represent order."],
      ],
      caption: "A representation pipeline, not a measured embedding. Our tiny decoder uses 12 features and adds position signals; the next experiment isolates geometry in just two dimensions.",
      concepts: [
        ["Why draw vectors as arrows?", "In two dimensions, the list [2, 1] is an arrow two units right and one up. Its length and direction give us a way to picture operations that also work in thousands of dimensions. Learned features need not correspond to a single human-readable concept on each axis."],
        ["Two ways to compare arrows", "The dot product multiplies corresponding coordinates and adds them. It depends on both length and direction. Cosine similarity divides by both vector lengths, isolating their angular alignment. We will call our two arrows q and k; attention will use those names for a query and a key in the next lesson."],
      ],
      terms: [
        ["Vocabulary", "The finite set of tokens the model can receive or predict."],
        ["Embedding", "A vector looked up from a learned table for a token ID."],
        ["Dimension", "One coordinate in a vector. Embedding width d is the number of coordinates per token."],
      ],
      deeper: ["Where does word order enter?", "Token embeddings alone cannot tell “cat follows dog” from the same tokens in a different order. Our decoder adds sinusoidal position vectors. Many modern models instead encode relative position through rotations of attention queries and keys (RoPE). Position signals and the mask that blocks future tokens have separate jobs."],
      experiment: "Compare the fixed arrow q = [2, 1] with k = [1, 1]. First predict what doubling k will do to the dot product and cosine similarity. Then drag, turn or shrink k. These chosen arrows have no learned word meanings.",
      next: "Next, attention will use dot products to decide how much information each token receives from other tokens.",
    },
    attention: {
      lead: "An embedding represents a token on its own. Attention lets its representation incorporate information from the surrounding sequence.",
      connection: "We turned tokens into vectors and compared vectors with dot products. Now we use those comparisons to move information between tokens.",
      heading: "Which earlier tokens are useful right now?",
      body: "In “the cat sat on the”, the last “the” cannot predict its continuation from its starting embedding alone. Attention combines information from the available positions. For each position, learned transformations make a query (what to look for), a key (what can be matched) and a value (what information to pass along). These are numerical vectors, not explicit questions or labels.",
      flow: [
        ["Compare", "query · each key", "Scaled dot products give a score for each available position."],
        ["Normalize", "scores → attention weights", "Softmax converts the scores into nonnegative weights that sum to one."],
        ["Mix", "Σ weight × value", "The output is a weighted mixture of the value vectors."],
      ],
      caption: "One attention head. Different heads learn different projections and can form different mixtures; no particular linguistic role is guaranteed for a head.",
      concepts: [
        ["Scores choose the weights; values supply the content", "A high attention weight means a value contributes strongly to this mixture. It does not mean that the value is numerically large or factually correct. Equal scores produce equal weights, even when the values themselves are very different."],
        ["Generation must not peek ahead", "A causal mask removes future positions from the available keys. When training on a whole sequence at once, the representation at a position must only use the prefix available there. The model uses that representation to predict the following token."],
      ],
      terms: [
        ["Query / key / value", "Three learned projections of token representations, used respectively to ask, match and transmit information."],
        ["Softmax", "Exponentiate scores and divide by their sum to obtain a normalized distribution."],
        ["Attention head", "One set of query, key and value projections and its resulting mixture."],
      ],
      deeper: ["Why scale the dot products?", "With roughly unit-variance independent coordinates, dot-product variance grows with vector width. Dividing scores by the square root of the key width keeps their scale more stable, helping prevent softmax from becoming extremely concentrated just because the vectors have more coordinates."],
      experiment: "Use two-dimensional queries and keys with scalar values so every contribution fits in a table. Compare equal scores, then change a future value with the causal mask on and off. The small numbers let you inspect the actual weighted sum.",
      next: "Next, we will place attention inside a transformer block alongside normalization, residual addition and a feed-forward network.",
    },
    block: {
      lead: "Attention is one operation inside a transformer. Assemble the surrounding operations into a block that can be repeated.",
      connection: "Attention gave each token a way to gather information from earlier tokens. We also need to process the gathered information while preserving a useful running representation.",
      heading: "A block refines the current representation",
      body: "Think of each token’s vector as a running working state. An attention sublayer computes an update from the sequence; a feed-forward network computes another update at each position. A residual connection adds each update back to the working state. Stacking blocks repeats this process with separate learned weights at each layer.",
      flow: [
        ["Gather context", "normalize → attention → add", "Attention mixes information across the positions allowed by the mask."],
        ["Transform features", "normalize → MLP → add", "A small feed-forward network transforms each position’s features."],
        ["Repeat", "block 1 → block 2 → …", "Each block receives the previous block’s updated token representations."],
      ],
      caption: "The pre-normalized block used in this notebook. Architectures differ in normalization, activation functions and positional encoding; the roles above provide the organizing idea.",
      concepts: [
        ["Why add the update?", "A residual connection gives the existing representation a direct path onward. If a sublayer proposes an all-zero update, the addition preserves the input. The model can learn a refinement instead of needing every sublayer to reconstruct everything useful from scratch."],
        ["Why normalize and use an MLP?", "Layer normalization rescales a token’s features before a sublayer, with learned scale and offset. The MLP (multilayer perceptron) expands the vector, applies a nonlinear function and projects it back. Attention exchanges information across positions; this MLP acts separately on each position, using the same weights at all positions."],
      ],
      terms: [
        ["Residual stream", "The sequence of working vectors carried forward by additions through the blocks."],
        ["Sublayer", "One component inside a block, such as attention or the feed-forward network."],
        ["Pre-normalization", "Applying normalization before each sublayer, rather than after its residual addition."],
      ],
      deeper: ["Is the MLP just another linear transformation?", "Two linear transformations in succession can be collapsed into one. A nonlinear activation between them prevents that collapse and lets the sublayer represent more complex functions. This decoder uses GELU and expands 12 coordinates to 24 before projecting back to 12. Other architectures use different widths and gated activations."],
      experiment: "Step through stored states of the tiny decoder. Begin by setting its attention update to zero and predict what the residual addition will retain. Then restore the update, inspect each operation and compare one block with several.",
      next: "Next, the final token representation must become scores for the vocabulary, so the generation loop can choose its next token.",
    },
    predict: {
      lead: "Finish the generation loop: turn the final representation into vocabulary scores, probabilities and one selected token.",
      connection: "The transformer blocks have built contextual token representations. At the last position, an output projection now produces one score for every possible next token.",
      heading: "The model scores; the decoding rule selects",
      body: "Those raw vocabulary scores are called logits. Softmax converts them into a probability distribution, as it did for attention scores. Here the distribution is over next tokens rather than input positions. A decoding rule then chooses a token, appends it to the context and starts another prediction step.",
      flow: [
        ["Project", "last vector → vocabulary logits", "Learned output weights produce a score for each token."],
        ["Normalize", "logits → probabilities", "Temperature adjusts the score scale before softmax."],
        ["Select", "sample → append → repeat", "Optionally restrict the candidates with top-p before drawing a token."],
      ],
      caption: "This closes the loop from lesson 1: text → tokens → vectors → contextual representations → next-token distribution → more text.",
      concepts: [
        ["Temperature changes how concentrated the distribution is", "Dividing the logits by a positive temperature below one emphasizes their differences; higher temperatures flatten the distribution. This changes how often lower-scored tokens are sampled. It does not supply missing facts or change the model’s stored weights."],
        ["Top-p changes which candidates remain", "Nucleus sampling sorts tokens by probability and keeps the shortest prefix whose cumulative probability reaches the cutoff p. It renormalizes this subset before sampling. The number of retained tokens depends on the distribution, unlike a fixed top-k rule."],
      ],
      terms: [
        ["Logit", "An unnormalized real-valued score for a token; it is not itself a probability."],
        ["Sampling", "Drawing a token randomly according to the chosen distribution."],
        ["Greedy decoding", "Always selecting a token with the highest score instead of sampling."],
      ],
      deeper: ["Does a token’s probability measure whether a statement is true?", "No. It describes the model’s conditional preference for a particular next text piece. A factual claim usually spans many tokens, and a fluent false statement can receive high probability. Sampling controls alter variation in the output; reliability needs separate evaluation and, often, external evidence."],
      experiment: "Hold four teaching logits fixed at [2, 1, 0, −1]. Predict the effect of lowering temperature, then adjust temperature and top-p independently. Compare the exact probabilities with counts from 100 random draws.",
      next: "We have followed inference from input to output. Next, ask where those fixed weights came from: a training objective and gradient updates.",
    },
    training: {
      lead: "Inference uses the weights. Training creates them by measuring prediction errors and repeatedly adjusting the parameters.",
      connection: "We can now trace a complete prediction with fixed weights. To learn those weights, we need examples of what followed each context and a way to score the model’s predictions.",
      heading: "Use the next token as a training target",
      body: "In text such as “the cat sat on the mat”, each prefix provides an input and the following token provides a target. This is self-supervised learning: the training signal comes from the text itself. Cross-entropy loss penalizes the model when it gives the observed next token a low probability. Training tries to reduce the average loss across many examples.",
      flow: [
        ["Predict", "context → next-token probabilities", "Use the current parameters in a forward pass."],
        ["Measure", "probability of target → loss", "For one observed token, the loss is its negative log-probability."],
        ["Update", "gradients → new parameters", "Backpropagation computes derivatives; an optimizer uses them to adjust the weights."],
      ],
      caption: "During training, a causal transformer can evaluate many next-token targets in parallel. Generating a fresh sequence still needs the preceding generated tokens.",
      concepts: [
        ["A gradient tells you how a parameter affects loss", "The gradient collects the loss derivative with respect to every parameter. A basic gradient-descent step moves against that gradient. The learning rate controls step size: small steps can be slow, while overly large steps can overshoot useful values."],
        ["Fit the examples, then check generalization", "Training loss describes data used to update the model. Held-out loss measures data withheld from those updates. Their difference helps diagnose whether better fitting translates to new examples, but interpretation depends on how the datasets were sampled and whether their distributions match."],
      ],
      terms: [
        ["Loss", "A numerical penalty that the training procedure aims to reduce."],
        ["Gradient", "The vector of partial derivatives of loss with respect to parameters."],
        ["Bigram model", "A model whose next-token distribution depends only on the immediately preceding token."],
      ],
      deeper: ["Why does this lab train a bigram table?", "A full transformer has many interacting parameters. Here we train a separate table with one row of next-token logits per current token, so every gradient update is small and inspectable. The objective is still next-token cross-entropy, but this table has no attention and cannot learn dependencies beyond one token. The transformer in earlier lessons remains untrained."],
      experiment: "Run real gradient updates on the bigram table and compare training and held-out loss. Vary the learning rate, inspect earlier steps, and try a deliberately conflicting held-out distribution. That last control demonstrates distribution shift, not a clean test of ordinary overfitting.",
      next: "Next, we will separate learning to continue text from learning to follow instructions and prefer useful assistant responses.",
    },
    alignment: {
      lead: "Pretraining teaches continuation. Post-training changes the model’s behavior using demonstrations, preferences or reward signals.",
      connection: "Training gave us a way to change weights to improve an objective. Now we change the examples and objective to encourage the behavior we want from an assistant.",
      heading: "A good continuation is not always a good answer",
      body: "A pretrained model has learned patterns across its training text. To encourage instruction following, supervised fine-tuning (SFT) trains it on examples of prompts and desired responses. Preference training adds comparisons: for the same prompt, one candidate response is judged better than another. These signals shape behavior, but their quality depends on the examples and judges.",
      flow: [
        ["Pretrain", "text → continuation ability", "Learn broad statistical structure from next-token prediction."],
        ["Demonstrate", "prompt + desired response", "SFT increases the likelihood of example assistant responses."],
        ["Prefer", "chosen response vs rejected response", "Preference objectives reward relative improvements in favored responses."],
      ],
      caption: "A common conceptual progression, not a universal training recipe. Modern pipelines can interleave data collection, reinforcement learning, verification and supervised updates.",
      concepts: [
        ["Two routes from preferences to updates", "In a common RLHF pipeline, human preferences train a reward model, and reinforcement learning uses that reward to update the assistant. Direct Preference Optimization (DPO) instead optimizes a loss on chosen/rejected response pairs relative to a fixed reference model, without that separate reward-model training step."],
        ["Read the DPO experiment’s scores carefully", "For each complete response, we compare its probability under the current model with its probability under the reference, using a log-ratio. The chosen response’s log-ratio minus the rejected response’s log-ratio is the preference margin. The one-pair DPO loss depends on that margin and a scale parameter β."],
      ],
      terms: [
        ["Post-training", "Further training after broad pretraining to shape capabilities, behavior or task performance."],
        ["Reference model", "A fixed comparison model used in this preference objective."],
        ["Log-ratio", "log(current probability / reference probability). Zero means the two probabilities are equal."],
      ],
      deeper: ["Why does a preference win not establish truth?", "A judge might favor a response because it is clear, agreeable or persuasive, even if it contains an error. The objective improves the signal it receives. Reliable post-training therefore depends on data design, reward design and evaluation; factual verification is a separate source of evidence."],
      experiment: "Inspect the loss for one chosen/rejected pair. Raise the chosen log-ratio while holding the rejected one fixed, then shift both by the same amount. This is a loss calculation with illustrative sequence ratios, not a trained assistant.",
      next: "We have separated inference from several forms of training. Next, explore what extra computation at answer time can—and cannot—buy.",
    },
    reasoning: {
      lead: "A system can spend more computation on a question by generating intermediate work, considering candidates or checking results.",
      connection: "Post-training can teach useful problem-solving behavior. At inference time, a system can also allocate more work to each question without changing its weights during that answer.",
      heading: "One attempt, several attempts, and a checker",
      body: "Test-time compute is computation spent while solving a particular input. It can include longer generated reasoning, repeated candidate answers, search, tool calls or verification. These mechanisms have different tradeoffs. To isolate one of them, begin with a simple question: if one attempt sometimes succeeds, how much can several attempts help?",
      flow: [
        ["Generate", "one question → several candidates", "More attempts may explore different ways to solve the same problem."],
        ["Check", "candidates → evidence", "A test, verifier or external tool tries to distinguish correct answers."],
        ["Select", "evidence → final answer", "Having a correct candidate only helps if the system can identify and use it."],
      ],
      caption: "A conceptual system diagram. The lab below calculates candidate availability under stated probability assumptions; it does not simulate reasoning or a verifier.",
      concepts: [
        ["Independence is the optimistic comparison", "If attempts fail independently, each new attempt creates another chance. If all attempts repeat the same error, they can fail together. Real candidate outputs may share misconceptions, training data and prompts, so independence is an assumption to examine."],
        ["Finding and delivering are different events", "Even when the candidate set contains a correct solution, an imperfect checker can reject it or select an incorrect one. More candidates can also increase cost and expose weaknesses in the selection rule. Evaluate the final delivered answer as well as intermediate candidates."],
      ],
      terms: [
        ["Test time / inference time", "The period when a trained system processes a particular input."],
        ["Independent attempts", "Knowing one attempt’s outcome gives no information about another’s outcome, under the assumed model."],
        ["Verifier", "A procedure that evaluates a candidate, such as running unit tests or checking a calculation."],
      ],
      deeper: ["How does reinforcement learning fit into reasoning models?", "Reinforcement learning is a training procedure that changes weights using reward signals. It can encourage strategies whose results can be checked, such as some mathematical or programming tasks. Using those trained strategies for a new question happens at inference time. More inference work and better training are distinct ways of changing system performance."],
      experiment: "Assume each attempt has a stated success probability. Compare independent attempts with perfectly correlated attempts as you increase the count. Read the result as the probability of at least one correct candidate being available, before any checker makes a selection.",
      next: "Extra computation has a cost. Next, examine an architecture that makes only a subset of its expert networks active for each token.",
    },
    experts: {
      lead: "Mixture-of-experts models expand available parameters while routing each token through only a selected subset of expert networks.",
      connection: "We just considered spending more computation per answer. Now return inside the transformer to ask how a larger model can limit the work done per token.",
      heading: "Replace one feed-forward network with a choice of experts",
      body: "Recall the MLP inside a transformer block: it transforms each token’s features after attention. In a common mixture-of-experts (MoE) design, a set of expert MLPs replaces that single network. A learned router scores the experts for the current token representation and selects a small number to evaluate. Their outputs are combined into the sublayer’s update.",
      flow: [
        ["Route", "token vector → expert scores", "The router’s scores depend on the current representation."],
        ["Activate", "choose k of E experts", "Only the selected expert MLPs process this token in this simplified design."],
        ["Combine", "weighted expert outputs → update", "The residual path carries the resulting update onward."],
      ],
      caption: "Experts are learned neural networks; their names do not imply predefined topics. Some architectures also have shared experts or other routing arrangements.",
      concepts: [
        ["Stored capacity and active work differ", "Increasing the total expert count adds parameters that can be stored and trained. Keeping the number selected per token fixed can limit the expert computation per token. It does not eliminate shared work such as attention, and all those stored weights still need memory or distribution across devices."],
        ["Routing has systems costs", "Balanced routing helps avoid overloading some experts while leaving others idle. Communication, memory movement, batching and hardware utilization affect elapsed time. Selecting two of eight experts is therefore not a promise of one quarter of the whole model’s latency."],
      ],
      terms: [
        ["Router / gate", "The learned function assigning expert scores and combination weights."],
        ["Sparse activation", "Using only part of the available model for a particular input token."],
        ["Active parameters", "Parameters used for a particular computation, as distinct from all stored parameters."],
      ],
      deeper: ["Where do quantization and FlashAttention fit?", "They address different costs. Quantization represents numbers with fewer bits, reducing storage and potentially changing computation and accuracy. FlashAttention reorganizes exact attention to reduce memory traffic. Neither is an expert-selection rule, and neither gives a universal speedup independent of hardware and workload."],
      experiment: "Rotate a chosen two-dimensional token vector and vary how many of eight experts are selected. Inspect the computed router scores and normalized gates. This toy router does not execute expert networks or measure hardware runtime.",
      next: "Next, distinguish saving previously computed attention values from retrieving new information to add to the context.",
    },
    memory: {
      lead: "Two very different ideas are often called memory: reusing computed values and supplying the model with retrieved information.",
      connection: "Expert routing changed which networks do work. Another efficiency technique reuses work already done during generation; separately, retrieval changes which information the model receives.",
      heading: "What is being stored, and what is being added?",
      body: "During generation, old tokens remain in the context as new ones arrive. A key/value (KV) cache stores earlier attention keys and values so they do not need to be recomputed at each step. Retrieval-augmented generation (RAG) instead finds external material and places relevant passages into the model’s input. One saves computation; the other supplies context.",
      flow: [
        ["Cache computation", "past tokens → saved K and V", "New queries can attend to the stored keys and values."],
        ["Retrieve information", "question → external passages", "A search procedure chooses material to include in the input."],
        ["Generate with context", "prompt + passages → answer", "Ordinary inference uses the supplied context with fixed model weights."],
      ],
      caption: "Caching and retrieval are distinct paths, not three sequential cache operations. A deployed system can use both.",
      concepts: [
        ["Longer context consumes more cache storage", "For an uncompressed dense cache, storage grows with token count, layer count, KV head count, head width and bytes per number, for both keys and values. Grouped-query attention lets several query heads share KV heads. Sharing can reduce storage without shortening the supplied context."],
        ["Retrieval needs evidence checks", "A search score measures the retriever’s notion of relevance, not whether a passage supports the answer. Adding a retrieved document can change the output while leaving the weights fixed, just like adding a token in lesson 1. Documents may be irrelevant, outdated or contradictory."],
      ],
      terms: [
        ["KV cache", "Saved attention keys and values for processed tokens, reused during generation."],
        ["RAG", "Retrieval-augmented generation: finding external material and providing it as context."],
        ["Context window", "The amount of token context a system can accept for a prediction; it is not a guarantee of reliable use of every detail."],
      ],
      deeper: ["Does a cache stop the model looking at earlier tokens?", "No. The new query can still compare against earlier keys and mix earlier values; the cache avoids regenerating those keys and values. Long-context computation and memory remain important. This notebook’s tiny decoder recomputes its full prefix, while the separate cache lab calculates an explicit storage formula."],
      experiment: "First calculate the storage effect of doubling context length or changing the number of KV heads. Then search four local notes using word overlap. Notice that a high retrieval score and factual support are different claims.",
      next: "So far our inputs have been text. Next, see how an image can become a sequence of vectors that a model can process.",
    },
    multimodal: {
      lead: "The representation idea extends beyond text. An image can be converted into a sequence of visual features.",
      connection: "Retrieval added more text to the context. Multimodal models broaden the types of input, so we return to the text-to-vector question from lesson 2 with an image instead.",
      heading: "Give an image a sequence representation",
      body: "One common vision-transformer approach divides an image into a grid of patches. Each patch’s pixel values are projected into a vector, with position information indicating where it came from. A vision encoder can then process the sequence. A multimodal system must connect those visual representations to the language model; the details vary by architecture.",
      flow: [
        ["Divide", "image → grid of patches", "Patch width controls how many pieces cover the image."],
        ["Represent", "patch pixels → vectors", "A learned projection maps each patch to features."],
        ["Connect", "visual features + language", "An encoder and connector can supply visual information to a language model."],
      ],
      caption: "A common patch-based route, not a universal visual tokenizer. Production systems may resize, crop, merge or compress the visual sequence.",
      concepts: [
        ["Count both spatial dimensions", "A 224 × 224 image split into 16 × 16 patches has 14 rows and 14 columns: 196 patches. Halving the patch side doubles the number of rows and doubles the columns, producing four times as many patches. This is a sequence-length tradeoff before considering any compression."],
        ["More patches do not automatically mean better understanding", "Finer patches retain different spatial detail but increase the raw sequence length. Image resolution, the encoder, training data and the connector all affect what the model can use. Geometry alone cannot establish recognition accuracy or exact inference cost."],
      ],
      terms: [
        ["Modality", "A type of data, such as text, images or audio."],
        ["Vision encoder", "A network that transforms visual inputs into representations for later processing."],
        ["Connector", "A learned mapping or interaction that makes visual features usable by the language system."],
      ],
      deeper: ["What changes for audio and video?", "Audio can be represented using time windows or learned discrete units. Video adds a temporal sequence of frames or spatiotemporal patches. These inputs create their own length, timing and compression questions. The shared idea is to create numerical representations while preserving the structure needed for the task."],
      experiment: "Change a square image’s size and its patch width. Predict the patch count before changing the grid, then explain its growth using rows × columns. The picture is an illustration; this lab does not run a vision encoder or recognize objects.",
      next: "We can now describe the main parts of a modern LLM system. Finally, decide what evidence would show that the whole system works for your task.",
    },
    evaluation: {
      lead: "Turn architectural and training claims into testable questions about the tasks you actually need a system to perform.",
      connection: "We have followed representations, inference, learning and several modern extensions. To compare the resulting systems, we need representative tasks and a clear definition of success.",
      heading: "What does a score of 70% tell you?",
      body: "Start by defining the unit of evaluation: a question, a programming task, a complete tool-using workflow, or another outcome you care about. Define success and select relevant examples before looking at a score. A measured success rate summarizes those particular trials; its usefulness depends on what was tested and how it relates to future work.",
      flow: [
        ["Define", "task + success rule", "Specify what counts as a correct or useful outcome."],
        ["Measure", "representative cases → outcomes", "Record the model, prompt, tools and computation budget."],
        ["Interpret", "score + uncertainty + limitations", "Ask what the evidence can support outside the measured examples."],
      ],
      caption: "The experiment isolates sampling uncertainty for a success proportion. An actual evaluation must also address dependence, data contamination, judge errors and distribution shift.",
      concepts: [
        ["Sample size changes precision", "Seven successes in ten trials and 700 in 1,000 both give 70%. Under independent, representative trials, the larger sample estimates the underlying success probability more precisely. A Wilson interval expresses uncertainty from finite sampling under a binomial model."],
        ["Precision does not fix a biased test", "Repeating the same question many times does not create broad coverage. A narrow interval on leaked, duplicated or irrelevant tasks can still mislead. For modern systems, compare the complete configuration—including tools and test-time budget—alongside quality, cost and failure modes."],
      ],
      terms: [
        ["Benchmark", "A specified set of tasks and scoring procedures used to compare systems."],
        ["Sampling uncertainty", "Variation in an estimate caused by observing a finite sample of outcomes."],
        ["Distribution shift", "A difference between the task or data distribution measured and the one encountered in use."],
      ],
      deeper: ["What does a 95% confidence interval mean?", "Under the assumed sampling model, a procedure with nominal 95% coverage produces intervals containing the fixed underlying parameter in about 95% of repeated samples; Wilson coverage is approximate. It is not a statement that every source of uncertainty or bias is included, or a posterior probability for this already computed interval."],
      experiment: "Keep the observed rate near 70% and change the number of trials. Compare the Wilson intervals, then test the 0% and 100% boundaries. Finally, decide whether a much larger but unrepresentative test justifies a stronger claim.",
      next: "You now have a framework for reading new model reports: identify what changed in the system, what was actually measured and which assumptions connect the two.",
    },
  };

  global.Course.guides = guides;
  global.Course.parts = [
    { label: "Start with text", range: "01–02", id: "overview", description: "The prediction loop, tokens and vectors." },
    { label: "Inside a transformer", range: "03–05", id: "attention", description: "Attention, blocks and next-token selection." },
    { label: "How models learn", range: "06–07", id: "training", description: "Training objectives and assistant behavior." },
    { label: "Modern LLM systems", range: "08–12", id: "reasoning", description: "Reasoning, experts, retrieval, vision and evaluation." },
  ];
})(typeof window !== "undefined" ? window : globalThis);
