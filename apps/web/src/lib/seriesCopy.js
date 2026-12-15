const descriptions={
 'react-javascript':'JavaScript, React, interface architecture and the details behind dependable frontend code.',
 'core-java':'Core Java concepts, object-oriented design, collections, concurrency and practical Java development.',
 'spring-boot':'Spring Boot, REST APIs, persistence, security and backend architecture.',
 'go-backend':'Go, HTTP services, concurrency and the design of maintainable backends.',
 'machine-learning':'Model development, data preparation, evaluation and practical machine learning.',
 'deep-learning':'Neural networks, training methods and modern deep learning architectures.',
 'nlp':'Text processing, language models, embeddings and natural language applications.',
 'langchain':'LLM applications, retrieval, tools and LangChain implementation notes.',
 'langgraph':'Stateful agent workflows, orchestration, tools and reliability with LangGraph.',
 'langgraph4j':'Java-based AI orchestration, graph workflows and backend integration.',
 'devops':'Containers, Kubernetes, CI/CD, cloud infrastructure and operational tooling.',
 'system-design':'Architecture, scalability, reliability and engineering trade-offs.'
};
export function seriesDescription(series){return series?.publicDescription||descriptions[series?.slug]||'Related technical articles and implementation notes on '+(series?.title||'this topic')+'.';}
