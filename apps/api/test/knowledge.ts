import { readFileSync } from "node:fs";

export const knowledgeFiles = ["profile", "experience", "skills", "education", "projects/backend-engineering"];

export function readKnowledge(file: string): string {
  return readFileSync(new URL(`../../../knowledge/${file}.md`, import.meta.url), "utf8");
}

/** Technologies that a model might add because they are common in similar profiles. */
const commonTechnologies = [
  "Python", "JavaScript", "TypeScript", "Node.js", "Kotlin", "Scala", "Groovy", "Golang", "Rust", "Ruby", "PHP",
  "Vue", "Next.js", "Django", "Flask", "Hibernate", "JPA", "Spring Cloud", "Spring Security", "Spring Data",
  "Spring MVC", "Quarkus", "Micronaut", "Kafka", "RabbitMQ", "ActiveMQ", "GraphQL", "gRPC", "Elasticsearch",
  "DynamoDB", "Cassandra", "SQL Server", "MariaDB", "Lambda", "EC2", "S3", "ECS", "EKS", "RDS", "SQS", "SNS",
  "CloudWatch", "CloudFormation", "Terraform", "Ansible", "Helm", "Azure", "GitHub Actions", "GitLab", "Gradle",
  "Selenium", "Cucumber", "Cypress", "Testcontainers", "Grafana", "Prometheus", "Splunk", "Datadog", "Jira",
];

function mentions(text: string, technology: string): boolean {
  const name = technology.replace(/[.]/g, "\\.");
  return new RegExp(`(?<![\\p{L}\\d])${name}(?![\\p{L}\\d])`, "iu").test(text);
}

const knowledge = knowledgeFiles.map(readKnowledge).join("\n");
const undocumented = commonTechnologies.filter((technology) => !mentions(knowledge, technology));

/** Returns the technologies in an answer that neither the knowledge base nor the question names. */
export function findInventedTechnologies(answer: string, question: string): string[] {
  return undocumented.filter((name) => mentions(answer, name) && !mentions(question, name));
}
