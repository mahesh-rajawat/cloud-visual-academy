/** AWS Certified Solutions Architect - Associate (SAA-C03) architecture scenarios. */
import { chooser } from '../chooser'
import type { ScenarioGroup } from '../scenario'

const saaGroup: ScenarioGroup = {
  id: 'aws-saa-sim',
  fidelity: 'accurate-model',
  fidelityNote: 'Matches the documented SAA-C03 domain choices and AWS service roles. Costs and capacities are illustrative.',
  scenarios: [
    chooser({
      id: 'saa-secure-access', title: 'Secure access', description: 'Choose the AWS identity pattern.', requirementLabel: 'Requirement', answerLabel: 'Choice',
      answers: ['IAM Identity Center', 'Cross-account IAM role', 'IAM instance role', 'IAM user access keys', 'Service control policy'],
      answerNotes: { 'IAM Identity Center': 'Central workforce identity and permission sets.', 'Cross-account IAM role': 'Temporary access between accounts.', 'IAM instance role': 'Workload credentials for EC2.', 'IAM user access keys': 'Long-term credentials; use only when required.', 'Service control policy': 'Account permission guardrail; does not grant access.' },
      cases: [
        { value: 'workforce', label: 'Corporate employees access several accounts', answer: 'IAM Identity Center', why: 'Federated workforce access and centralized permission sets.' },
        { value: 'cross', label: 'Account A needs read-only access to logs in Account B', answer: 'Cross-account IAM role', why: 'Assume a role with temporary credentials.' },
        { value: 'ec2', label: 'EC2 needs to call DynamoDB', answer: 'IAM instance role', why: 'No access keys in application files.' },
        { value: 'guardrail', label: 'Prevent member accounts from disabling CloudTrail', answer: 'Service control policy', why: 'SCPs set maximum account permissions.' },
      ],
    }),
    chooser({
      id: 'saa-resilience', title: 'Resilience and loose coupling', description: 'Choose a resilience or decoupling pattern.', requirementLabel: 'Requirement', answerLabel: 'Pattern',
      answers: ['Multi-AZ + load balancing', 'Multi-Region failover', 'SQS buffering', 'SNS fan-out', 'Step Functions orchestration', 'Auto Scaling'],
      answerNotes: { 'Multi-AZ + load balancing': 'Survives AZ failure within a Region.', 'Multi-Region failover': 'Survives Regional loss.', 'SQS buffering': 'Decouples and absorbs bursts.', 'SNS fan-out': 'Publishes one event to several subscribers.', 'Step Functions orchestration': 'Coordinates stateful workflows.', 'Auto Scaling': 'Adds and removes capacity with demand.' },
      cases: [
        { value: 'az', label: 'Keep a web tier available after an AZ outage', answer: 'Multi-AZ + load balancing', why: 'Spread targets across AZs.' },
        { value: 'region', label: 'Continue service after an entire Region fails', answer: 'Multi-Region failover', why: 'Regional disaster recovery.' },
        { value: 'burst', label: 'Absorb a burst before workers process events', answer: 'SQS buffering', why: 'Queue decouples and buffers.' },
        { value: 'events', label: 'Notify several independent consumers about one order', answer: 'SNS fan-out', why: 'Publish-subscribe delivery.' },
        { value: 'workflow', label: 'Coordinate retries and compensating steps', answer: 'Step Functions orchestration', why: 'Managed workflow state machine.' },
      ],
    }),
    chooser({
      id: 'saa-storage-compute', title: 'Storage and compute', description: 'Match workload needs to AWS services.', requirementLabel: 'Requirement', answerLabel: 'Choice',
      answers: ['Amazon S3', 'Amazon EBS', 'Amazon EFS', 'Amazon FSx', 'Amazon EC2', 'AWS Lambda', 'AWS Fargate', 'AWS Batch'],
      answerNotes: { 'Amazon S3': 'Scalable object storage.', 'Amazon EBS': 'Persistent AZ-scoped block storage for EC2.', 'Amazon EFS': 'Elastic shared file storage for Linux.', 'Amazon FSx': 'Managed Windows or Lustre/other purpose file systems.', 'Amazon EC2': 'Virtual servers with OS control.', 'AWS Lambda': 'Event-driven serverless functions.', 'AWS Fargate': 'Serverless compute for containers.', 'AWS Batch': 'Managed batch scheduling.' },
      cases: [
        { value: 'objects', label: 'Store images and videos for global download', answer: 'Amazon S3', why: 'Durable, highly scalable object storage.' },
        { value: 'volume', label: 'Attach persistent boot storage to one EC2 instance', answer: 'Amazon EBS', why: 'Block storage for EC2.' },
        { value: 'linuxfiles', label: 'Share a file system across Linux instances', answer: 'Amazon EFS', why: 'Managed elastic NFS.' },
        { value: 'windows', label: 'Provide SMB file shares with Active Directory', answer: 'Amazon FSx', why: 'Managed Windows file service.' },
        { value: 'event', label: 'Resize an image when uploaded', answer: 'AWS Lambda', why: 'Event-driven serverless code.' },
        { value: 'containers', label: 'Run containers without managing EC2 hosts', answer: 'AWS Fargate', why: 'Serverless container compute.' },
      ],
    }),
    chooser({
      id: 'saa-database-network', title: 'Database and network', description: 'Choose a purpose-built database or network service.', requirementLabel: 'Requirement', answerLabel: 'Choice',
      answers: ['Amazon RDS', 'Amazon Aurora', 'Amazon DynamoDB', 'Amazon ElastiCache', 'Amazon Neptune', 'Amazon VPC', 'AWS Transit Gateway', 'AWS PrivateLink', 'Amazon CloudFront'],
      answerNotes: { 'Amazon RDS': 'Managed relational databases.', 'Amazon Aurora': 'MySQL/PostgreSQL-compatible relational database with replicated storage.', 'Amazon DynamoDB': 'Serverless key-value/document database.', 'Amazon ElastiCache': 'In-memory cache.', 'Amazon Neptune': 'Graph database.', 'Amazon VPC': 'Isolated virtual network.', 'AWS Transit Gateway': 'Central network hub.', 'AWS PrivateLink': 'Private access to AWS services.', 'Amazon CloudFront': 'Global CDN.' },
      cases: [
        { value: 'sql', label: 'Managed PostgreSQL with automated backups', answer: 'Amazon RDS', why: 'Managed relational database.' },
        { value: 'nosql', label: 'Serverless key-value data at any scale', answer: 'Amazon DynamoDB', why: 'Purpose-built key-value/document database.' },
        { value: 'cache', label: 'Reduce database load with cached sessions', answer: 'Amazon ElastiCache', why: 'Managed in-memory cache.' },
        { value: 'graph', label: 'Relationship-heavy friend-of-friend queries', answer: 'Amazon Neptune', why: 'Graph database.' },
        { value: 'hub', label: 'Centralize routing for many VPCs', answer: 'AWS Transit Gateway', why: 'Hub-and-spoke network.' },
        { value: 'private', label: 'Reach S3 privately without public routes', answer: 'AWS PrivateLink', why: 'Private service endpoints.' },
        { value: 'cdn', label: 'Cache static content near global users', answer: 'Amazon CloudFront', why: 'Edge caching.' },
      ],
    }),
    chooser({
      id: 'saa-cost-optimize', title: 'Cost optimization', description: 'Choose the lowest-cost option that meets the requirement.', requirementLabel: 'Requirement', answerLabel: 'Choice',
      answers: ['S3 Glacier Deep Archive', 'S3 Intelligent-Tiering', 'Spot Instances', 'Compute Savings Plans', 'DynamoDB on-demand', 'VPC endpoints', 'S3 lifecycle policy'],
      answerNotes: { 'S3 Glacier Deep Archive': 'Lowest-cost long-term archive.', 'S3 Intelligent-Tiering': 'Unknown-changing object access patterns.', 'Spot Instances': 'Interruptible spare capacity at a discount.', 'Compute Savings Plans': 'Committed use for predictable compute.', 'DynamoDB on-demand': 'Variable, unpredictable NoSQL request volume.', 'VPC endpoints': 'Private AWS service access.', 'S3 lifecycle policy': 'Automate tiering and expiration.' },
      cases: [
        { value: 'archive', label: 'Retain 10-year compliance records at lowest cost', answer: 'S3 Glacier Deep Archive', why: 'Lowest-cost archive tier.' },
        { value: 'unknown', label: 'Object access pattern is unknown', answer: 'S3 Intelligent-Tiering', why: 'Automatic tier movement.' },
        { value: 'batch', label: 'A fault-tolerant batch job can be interrupted', answer: 'Spot Instances', why: 'Use spare capacity at lower cost.' },
        { value: 'steady', label: 'EC2 usage is steady for three years', answer: 'Compute Savings Plans', why: 'Committed-use discount.' },
        { value: 'unpredictable', label: 'DynamoDB traffic is unpredictable', answer: 'DynamoDB on-demand', why: 'Pay per request instead of provisioning.' },
        { value: 'private', label: 'Avoid public internet transfer for private S3 access', answer: 'VPC endpoints', why: 'Private AWS network access.' },
        { value: 'expire', label: 'Move logs to archive after 90 days', answer: 'S3 lifecycle policy', why: 'Automated tiering and expiration.' },
      ],
    }),
  ],
}

export const groups: ScenarioGroup[] = [saaGroup]
