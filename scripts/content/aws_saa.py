"""AWS Certified Solutions Architect - Associate (SAA-C03) curriculum modules."""
from _awshelp import D, A
from _walkkit import N, S, walk
from builder import animation, lesson, q, CUR

E = "aws-saa-c03"
T = "frontend/src/simulations/groups/aws-saa.test.ts"
IDS = [f"SAAC03-{d}.{n}" for d, n in [(1,1),(1,2),(1,3),(2,1),(2,2),(3,1),(3,2),(3,3),(3,4),(3,5),(4,1),(4,2),(4,3),(4,4)]]
animation("aws-saa-sim", "SAA-C03 architecture decisions", E, IDS, "accurate-model", T,
          "Choose secure, resilient, high-performing and cost-optimized AWS architecture patterns.")

D1 = "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/"

def cfg(portal, cli=""):
    return {"prerequisites": ["AWS fundamentals; a valid AWS account for hands-on practice"],
            "permissions": ["Least-privilege IAM permissions for the resources shown"],
            "limits": ["Architecture simulations require no AWS account; real labs may create billable resources"],
            "portal": portal, "cli": cli,
            "powershell": "Use AWS Tools for PowerShell or the AWS CLI when a command-line example is preferred."}

def lab(objective):
    return {"type": "A", "objective": objective, "duration": 15,
            "steps": ["Open the architecture scenario.", "Select the requirement and candidate service.", "Apply and verify the expected checks.", "Explain why alternatives do not meet the requirement."],
            "expected": ["The architecture satisfies the stated requirement."],
            "validation": [("aws-saa-correct", "Produced a correct architecture"), ("aws-saa-improve", "Chose a less suitable alternative")],
            "failures": ["Choosing a service for popularity instead of requirements"],
            "cleanup": ["Simulation only: use Reset."]}

def L(id, title, objective_id, minutes, objective, foundation, engineer, example, diagram, portal, cli, troubleshooting, comparisons, misconceptions, decisions, docs, walkthrough=None):
    lesson(id=id, exam=E, title=title, objectives=[objective_id], minutes=minutes, objective=objective,
           prereqs=[("AWS cloud fundamentals", "CLFC02-1.1.1", "clf-benefits")], foundation=foundation,
           engineer=engineer, anim=("aws-saa-sim", "Compare the architecture options and verify the result."),
           diagram=diagram, example=example,
           config=cfg(portal, cli), lab=lab(objective), troubleshooting=troubleshooting,
           comparisons=comparisons, misconceptions=misconceptions, decisions=decisions, docs=docs,
           walkthrough=walkthrough)

_question_number = 0

def qa(number, stem, opts, correct, expl, docs, diff=2):
    global _question_number
    _question_number += 1
    qid=f"saa-q-{_question_number:03d}-{number}"
    q(qid, E, number, diff, "scenario", "single", stem,
      [("abcdefgh"[i], o[0], o[1]) for i, o in enumerate(opts)], [correct], expl, [docs])

SAA_DOC = D1 + "solutions-architect-associate-03-domain"

IAM_CLI_WALK = walk(
    "Start with one AWS account, protect root, create individual workforce access, then use IAM roles and the AWS CLI with temporary credentials.",
    ["Root user and MFA", "IAM users, groups, policies and least privilege", "Roles, STS and federation", "AWS CLI setup, profiles and SSO", "Commands, filters, output and troubleshooting"],
    [N("root","Root user",90,70,"identity","email + password"),N("mfa","Root MFA",90,210,"security","second factor"),
     N("group","IAM group",300,70,"identity","job-based"),N("policy","IAM policy",500,70,"security","Allow / Deny"),
     N("ic","IAM Identity Center",300,210,"identity","one sign-in"),N("role","IAM role",500,210,"security","temporary STS credentials"),
     N("cli","AWS CLI",700,210,"service","signed API calls"),N("api","AWS API",700,70,"globe","authenticated by IAM")],
    [S("problem","Shared root","One shared password for the whole team","An AWS account has one root identity. Everyone knows the same password and uses it for daily work. One mistake or leaked password could compromise billing and every AWS resource.",add=["root"],focus=["root"]),
     S("technique","Protect root","Lock down the root user","Enable MFA, never create root access keys, store recovery information securely and use root only for the few root-only tasks. Close the account, change certain account settings and restore access only through root when no administrator can sign in.",add=["mfa"],edges=[("root","mfa","protect")],focus=["root","mfa"],learn=[0],key="The root user is the identity that created the account. Daily work should use IAM or IAM Identity Center."),
     S("technique","IAM identities","Give people individual identities","Create an IAM user only when a direct IAM identity is required. Prefer IAM Identity Center for a workforce, put users in groups and attach customer or AWS managed policies to the group. Roles are the right identity for AWS services and cross-account access.",add=["group","policy"],edges=[("group","policy","permissions")],focus=["group","policy"],learn=[1],tip="Users sign in or receive credentials. Groups organize users. Roles are assumed and have no permanent password or access key."),
     S("technique","Authorization","Evaluate every request","An explicit Deny always wins. A request is denied unless an applicable identity or resource policy allows it. SCPs set maximum account permissions. Permissions boundaries and session policies can limit the permissions of an IAM user or role session.",focus=["policy"],learn=[1],warn="An SCP does not grant permissions. An Allow plus an SCP limit can still be denied."),
     S("technique","Federation","Use temporary role access","IAM Identity Center gives workforce users one sign-in to accounts and applications. External identity providers such as Microsoft Entra ID can federate through SAML or OIDC. AWS STS returns temporary credentials when a user or workload assumes a role.",add=["ic","role"],edges=[("ic","role","permission set / trust")],focus=["ic","role"],learn=[2]),
     S("technique","AWS CLI","Configure the CLI from an SSO profile","Use aws configure sso to create a profile, aws sso login --profile <name> to authenticate and aws sts get-caller-identity to verify account and principal. Use --profile or AWS_PROFILE to select identities.",add=["cli","api"],edges=[("role","cli","temporary credentials"),("cli","api","signed requests")],focus=["cli","api"],learn=[3,4],key="The AWS CLI calls the same IAM-authenticated APIs as the console and SDK."),
     S("case","CLI in practice","Query, filter and troubleshoot AWS","Run aws <service> <operation> --region <Region> --output table. Use --query for JMESPath field selection and --filters for supported server-side filtering. Add --dry-run or --wait where supported. ExpiredToken means refresh credentials; AccessDeniedException means identify the SCP, policy, boundary or resource-policy limitation.",focus=["cli","api"],learn=[3,4],tip="Never embed access keys in source code or shell history. Workloads on EC2, ECS or Lambda should use IAM roles."),
     S("recap","Recap","From root access to least-privilege automation","Use the root account only for root tasks, give each person and workload an appropriate identity, grant least privilege and prefer temporary credentials. Use the CLI for repeatable API operations and verify who the CLI is acting as.",recap=["Root: MFA, no access keys, root-only tasks","IAM: users, groups, roles and policies","Authorization: explicit Deny, Allow and implicit Deny","Identity Center and STS: federation and temporary credentials","CLI: profiles, SSO, query, output, wait and troubleshooting"])
])

LESSONS = [
("saa-iam-cli", "Topic 1: IAM and AWS CLI", "SAAC03-1.1", 50,
 "Design least-privilege access for people and workloads, protect the root user, use temporary credentials and operate AWS through the CLI.",
 ["Authentication proves who is making a request; authorization decides whether IAM allows the request.", "IAM identities include users, groups, roles and identity policies. Resources can also have resource-based policies.", "The AWS CLI is a command-line interface to the same AWS APIs used by the console and SDK; it should use profiles and temporary credentials.", "The root user has unrestricted account-level power and must not be used for daily administration."],
 ["Root security: enable MFA, do not create root access keys, store recovery credentials safely and use root only for account-level or root-only tasks.", "Identity security: create individual identities; use IAM Identity Center and federation for a workforce, IAM groups for user collections and IAM roles for temporary workforce or workload access.", "Policy structure: Effect, Action, Resource and optional Condition in identity or resource policies. AWS managed policies are maintained by AWS; customer managed policies are defined and reused by the account.", "Policy evaluation: explicit Deny wins; an explicit Allow is required unless a resource-based policy grants a supported resource action; otherwise the request is implicitly denied.", "Policy guardrails: SCPs set maximum permissions for member accounts, permissions boundaries set the maximum permissions of an identity and session policies limit role-session permissions.", "Workload identities: EC2 uses an instance role through an instance profile, ECS uses task roles and Lambda uses an execution role. SDK applications should use the standard credential provider chain, not embedded keys.", "IAM Identity Center: central workforce sign-in with permission sets, account assignments and federation through SAML 2.0 or OIDC. STS issues temporary credentials when roles are assumed.", "AWS CLI setup: aws configure sso creates an SSO profile, aws sso login --profile <name> refreshes the session and aws sts get-caller-identity confirms the active account and principal.", "CLI syntax: aws <service> <operation> [--options]. Use --region, --profile, --output json|text|table|yaml, --query JMESPath, --filters, --page-size, --no-paginate and --no-cli-pager.", "Automation: use least-privilege roles or profiles, explicit Regions, JSON output and waiters. Do not place access keys or secrets in source code or shell history."],
 ("Least privilege for a new AWS team", ["A startup uses IAM Identity Center with a corporate directory, assigns ReadOnlyAccess and a narrow deployment permission set, attaches EC2 and Lambda workload roles, stores application secrets in Secrets Manager and runs AWS CLI commands through temporary SSO sessions."]),
 ([("root","Protected root",0,60,"identity"),("ic","IAM Identity Center",220,60,"identity"),("group","IAM group / policy",440,60,"security"),("role","IAM role / STS",660,60,"security"),("cli","AWS CLI",440,200,"service"),("api","AWS APIs",660,200,"globe")],[("root","ic","protect separately"),("ic","role","permission set"),("group","role","least privilege"),("role","cli","temporary credentials"),("cli","api","signed request")]),
 "IAM Dashboard > Security recommendations; IAM Identity Center > Permission sets; IAM > Roles", "aws configure sso\naws sso login --profile dev\naws sts get-caller-identity --profile dev\naws iam simulate-principal-policy --policy-source-arn <user-or-role-arn> --action-names <action> --resource-arns <resource>",
 [("AccessDenied despite an Allow", "Explicit Deny, SCP, permissions boundary or resource policy may block the action", "Inspect all applicable identity and resource policies, SCPs and boundaries; use aws sts get-caller-identity and CloudTrail to verify context"),("ExpiredToken or NoCredentialsError", "The SSO session or temporary credentials expired or no credential source was found", "Run aws sso login, verify AWS_PROFILE or --profile and choose an IAM role or workload credential provider"),("The CLI uses the wrong account", "An environment variable or profile overrides the intended identity", "Run aws sts get-caller-identity and check AWS_PROFILE, AWS_DEFAULT_PROFILE and AWS_ACCESS_KEY_ID")],
 [("Microsoft Entra ID", "IAM Identity Center provides AWS workforce federation; Azure RBAC separately authorizes Azure resources"),("Azure CLI", "Both CLIs issue signed API calls, use profiles or identity providers and support JSON/output filtering")],
 [("IAM roles have passwords", "Roles provide temporary credentials and are assumed through a trust policy"),("SCPs grant permissions", "SCPs set the maximum permissions available; an identity policy must still allow the action"),("Access keys are the preferred identity for applications", "Applications should use IAM roles and the standard credential provider chain instead of embedded keys"),("The console and CLI use different authorization systems", "Both send IAM-authenticated requests and use the same permission evaluation")],
 ["Use IAM Identity Center for workforce access, roles for workloads and cross-account access, least-privilege policies and temporary CLI credentials.", "Verify the active principal with aws sts get-caller-identity before automation and trace denied requests with IAM policy evaluation and CloudTrail."],
 [("AWS IAM User Guide", D+"IAM/latest/UserGuide/introduction.html"),("IAM best practices", D+"IAM/latest/UserGuide/best-practices.html"),("IAM Identity Center", D+"singlesignon/latest/userguide/what-is.html"),("AWS CLI", D+"cli/latest/userguide/cli-chap-welcome.html"),("STS temporary credentials", D+"IAM/latest/UserGuide/id_credentials_temp.html")]),

("saa-secure-workloads", "Design secure workloads and applications", "SAAC03-1.2", 40,
 "Secure VPC workloads, applications, network paths and external threats.",
 ["Security is enforced at every network layer: subnets, route tables, gateways, security groups and network ACLs.", "Application secrets, endpoints and external traffic require separate controls.", "Shield, WAF, Cognito, GuardDuty and Secrets Manager address different threat classes."],
 ["Public subnets route to an internet gateway and can accept only explicitly allowed ingress. Private subnets use NAT gateways or endpoints for controlled egress.", "Security groups are stateful and allow-only; network ACLs are stateless and evaluate numbered rules. Route tables decide reachability but do not replace security controls.", "Use PrivateLink or VPC endpoints for private service access, VPN or Direct Connect for hybrid networks, TLS and ACM for encryption in transit.", "Protect web traffic with AWS WAF and Shield, application users with Cognito or federation, threats with GuardDuty, and secrets with Secrets Manager."],
 ("Secure a public application", ["A web tier is behind an ALB in public subnets, data lives in private subnets, private endpoints avoid the internet, WAF filters requests and Secrets Manager rotates credentials."]),
 ([("internet","Internet",0,60,"globe"),("waf","WAF + Shield",180,60,"security"),("alb","ALB",360,60,"network"),("app","Private app subnet",540,60,"compute"),("db","Private data subnet",720,60,"database")],[("internet","waf"),("waf","alb"),("alb","app"),("app","db")]),
 "VPC > Subnets, route tables, security groups, network ACLs", "aws ec2 describe-security-groups",
 [("Public endpoint exposed unexpectedly", "Security group or route table permits public ingress", "Remove 0.0.0.0/0 ingress and restrict by source")],
 [("Azure NSG", "Azure NSGs combine stateful filtering and priorities; AWS separates security groups and network ACLs")],
 [("A security group is a deny firewall", "Security groups contain allow rules only and are stateful")],
 ["Layer controls: network segmentation, stateful and stateless filtering, service policies and threat detection"],
 [("Amazon VPC", D+"vpc/latest/userguide/what-is-amazon-vpc.html"),("AWS WAF", D+"waf/latest/developerguide/waf-chapter.html")]),

("saa-data-security", "Determine appropriate data security controls", "SAAC03-1.3", 35,
 "Protect data at rest and in transit using classification, governance, encryption and recovery controls.",
 ["Choose encryption based on data classification and compliance obligations.", "KMS manages keys and grants; ACM provides TLS certificates; CloudHSM is needed for customer-controlled HSM key storage.", "Retention, backups, replication and lifecycle policies keep data recoverable and compliant."],
 ["Encrypt data in transit with TLS and ACM certificates. Encrypt data at rest with AWS KMS keys or service-native encryption.", "Use key policies and IAM policies for least-privilege key use, key grants for services and automatic rotation for KMS keys where supported.", "Classify data, define retention and legal hold, apply S3 Block Public Access and bucket policies, and configure cross-Region or cross-account backups.", "Meet compliance with AWS Artifact, AWS Config rules, CloudTrail audit evidence and service-specific controls."],
 ("Protect regulated records", ["Records use KMS encryption, TLS in transit, deny-public bucket policies, point-in-time recovery and cross-Region copies with a defined retention lifecycle."]),
 ([("records","Classified records",0,60,"database"),("kms","AWS KMS",220,60,"security"),("tls","TLS / ACM",440,60,"network"),("backup","Backup / replication",660,60,"storage")],[("records","kms","encrypt"),("records","tls","protect"),("records","backup","recover")]),
 "S3 > Encryption and Block Public Access; KMS > Keys", "aws kms describe-key --key-id <key-id>",
 [("Encrypted backup restored in another account", "A key policy or grant blocks access", "Update key policy and IAM grants for the backup principal")],
 [("Azure Key Vault", "Azure Key Vault is comparable to AWS KMS and CloudHSM")],
 [("KMS automatically encrypts and decrypts every application payload", "Only integrated services and explicit SDK calls protect application data")],
 ["Classify, encrypt, control key access, retain and back up according to risk and compliance"],
 [("AWS KMS", D+"kms/latest/developerguide/overview.html"),("AWS Backup", D+"aws-backup/latest/devguide/whatisbackup.html")]),
]

TASKS = [
("SAAC03-2.1", "saa-scalable-loose", "Design scalable and loosely coupled architectures", "Use ELB, Auto Scaling, queues, events and serverless patterns to decouple components and scale independently."),
("SAAC03-2.2", "saa-high-availability", "Design highly available and/or fault-tolerant architectures", "Use multiple AZs or Regions, load balancing, failover and recovery strategies to remove single points of failure."),
("SAAC03-3.1", "saa-scalable-storage", "Determine high-performing and/or scalable storage solutions", "Choose object, block or file storage and scale each based on durability, throughput and access pattern."),
("SAAC03-3.2", "saa-elastic-compute", "Design high-performing and elastic compute solutions", "Choose EC2, containers, serverless or batch compute and scale on workload metrics."),
("SAAC03-3.3", "saa-database-performance", "Determine high-performing database solutions", "Choose relational, non-relational or purpose-built databases and integrate caching and read replicas."),
("SAAC03-3.4", "saa-network-performance", "Determine high-performing and/or scalable network architectures", "Create resilient network topologies with appropriate routing, load balancing and edge services."),
("SAAC03-3.5", "saa-data-ingestion", "Determine high-performing data ingestion and transformation solutions", "Design secure batch, streaming and analytical pipelines using the correct ingestion and transformation services."),
("SAAC03-4.1", "saa-cost-storage", "Design cost-optimized storage solutions", "Select storage tiers and lifecycles that minimize cost while meeting access and durability requirements."),
("SAAC03-4.2", "saa-cost-compute", "Design cost-optimized compute solutions", "Choose instance families, purchasing options and scaling strategies based on workload requirements."),
("SAAC03-4.3", "saa-cost-database", "Design cost-optimized database solutions", "Choose cost-effective database engines and retention, capacity and migration strategies."),
("SAAC03-4.4", "saa-cost-network", "Design cost-optimized network architectures", "Reduce transfer and connectivity costs through routing, NAT, endpoints and bandwidth choices."),
]

for objective, id, title, objective_text in TASKS:
    foundation = ["Start from the workload requirement, not the service name.", objective_text,
                  "Validate the choice against performance, resilience, security and cost before implementation."]
    engineer = [objective_text,
                "Compare alternative services and explain trade-offs for consistency, latency, availability and cost.",
                "Use AWS managed services, automation and monitoring where they improve operational or scaling outcomes.",
                "Design for future growth, failure and workload changes rather than a single static load estimate."]
    example = ("Architecture decision", [objective_text + " A production requirement is translated into a service choice, configuration and validation check."])
    diagram = ([("req","Requirement",0,60,"service"),("opt","AWS option",220,60,"compute"),("verify","Measure / verify",440,60,"security"),("cost","Cost / trade-off",660,60,"cost")],[("req","opt","choose"),("opt","verify","test"),("verify","cost","review")])
    docs = [("SAA-C03 official exam guide", D1+"solutions-architect-associate-03.html")]
    L(id, title, objective, 35, title+".", foundation, engineer, example, diagram,
      "AWS Management Console > relevant service", "aws <service> help",
      [("Candidate service does not meet the requirement", "It was selected without considering limits or failure modes", "Check official limits, architecture trade-offs and workload metrics")],
      [("AWS + on-premises", "Choose the AWS managed or edge service for the workload location and data path")],
      [("One service can meet every requirement", "Requirements determine the combination and trade-offs")],
      [objective_text], docs)

for lesson_data in LESSONS:
    if lesson_data[0] == "saa-iam-cli":
        L(*lesson_data, walkthrough=IAM_CLI_WALK)
    else:
        L(*lesson_data)

# 24 exam-style practice questions: two applied or recall questions for every official task.
QUESTION_DATA = {
"SAAC03-1.1": ("Which design gives workforce users temporary AWS access across accounts?", [("IAM Identity Center permission sets", "Correct."),("Shared IAM user access keys","No."),("Root account password","No."),("Security group rules","No.")], "a", "Identity Center centralizes workforce federation and permission sets.", D1+"solutions-architect-associate-03-domain1.html"),
"SAAC03-1.2": ("A web application in private subnets needs outbound package updates. What provides internet egress?", [("NAT gateway", "Correct."),("Public security group","No."),("Route 53 alias","No."),("AWS WAF only","No.")], "a", "Private subnets use a NAT gateway or similar managed egress without exposing inbound access.", D+"vpc/latest/userguide/vpc-nat-gateway.html"),
"SAAC03-1.3": ("Which service most directly manages encryption keys and key policies for AWS data?", [("AWS KMS", "Correct."),("AWS WAF","No."),("Amazon Route 53","No."),("AWS Shield","No.")], "a", "KMS provides key creation, policies and integrated encryption.", D+"kms/latest/developerguide/overview.html"),
"SAAC03-2.1": ("Bursty requests should not overwhelm a processing service. What pattern provides loose coupling?", [("Queue with SQS and independent workers", "Correct."),("Directly chained synchronous calls","No."),("A single EC2 instance","No."),("A security group alone","No.")], "a", "A queue absorbs bursts and lets producers and consumers scale independently.", D+"AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html"),
"SAAC03-2.2": ("What removes a single AZ failure for an EC2 web tier?", [("Multiple AZs behind a load balancer", "Correct."),("A larger instance in one AZ","No."),("A lifecycle policy","No."),("A NAT instance only","No.")], "a", "ELB distributes traffic across healthy targets in multiple AZs.", D+"elasticloadbalancing/latest/userguide/what-is-load-balancing.html"),
"SAAC03-3.1": ("Many Linux instances need a shared, elastic file system. What should they use?", [("Amazon EFS", "Correct."),("Amazon EBS","No."),("Instance store","No."),("Amazon S3 for block mounts","No.")], "a", "EFS provides managed elastic NFS file storage across instances and AZs.", D+"efs/latest/ug/whatisefs.html"),
"SAAC03-3.2": ("Which compute service runs event-driven functions without managing servers?", [("AWS Lambda", "Correct."),("Amazon EC2","No."),("Amazon EBS","No."),("Amazon RDS","No.")], "a", "Lambda runs event-triggered code with serverless scaling.", D+"lambda/latest/dg/welcome.html"),
"SAAC03-3.3": ("A read-heavy SQL workload needs offloaded reads. What helps?", [("RDS read replicas", "Correct."),("NACLs","No."),("S3 lifecycle rules","No."),("CloudFront origin shield only","No.")], "a", "Read replicas serve read traffic and reduce load on the primary.", D+"AmazonRDS/latest/UserGuide/Concepts.RDS_Fea_ReadReplicas.html"),
"SAAC03-3.4": ("A global application needs static anycast entry points and routing over the AWS network. What fits?", [("AWS Global Accelerator", "Correct."),("AWS KMS","No."),("Amazon EBS","No."),("AWS Backup","No.")], "a", "Global Accelerator provides static IP entry points and routes traffic onto the AWS network.", D+"global-accelerator/latest/dg/what-is-global-accelerator.html"),
"SAAC03-3.5": ("Near-real-time clickstream data must feed analytics. Which service collection is appropriate?", [("Kinesis ingest with Kinesis Data Firehose delivery", "Correct."),("AWS WAF only","No."),("Amazon RDS read replica only","No."),("EBS snapshots","No.")], "a", "Kinesis captures streaming data and Firehose can deliver it to destinations such as S3.", D+"streams/latest/devguide/what-is.html"),
"SAAC03-4.1": ("Long-term compliance archives can tolerate hour-long retrieval. Which storage tier is cheapest?", [("S3 Glacier Deep Archive", "Correct."),("S3 Standard","No."),("Amazon EBS gp3","No."),("Amazon EFS","No.")], "a", "Deep Archive is designed for the lowest-cost long-term retention.", D+"AmazonS3/latest/userguide/storage-class-glacier.html"),
"SAAC03-4.2": ("A fault-tolerant batch workload can stop at a two-minute notification. Which purchase option is cheapest?", [("Spot Instances", "Correct."),("On-Demand only","No."),("Dedicated Hosts","No."),("A reservation with no spare capacity","No.")], "a", "Spot instances use spare capacity at a discount and are suitable for interruptible workloads.", D+"AWSEC2/latest/UserGuide/using-spot-instances.html"),
"SAAC03-4.3": ("A key-value workload needs serverless scaling and single-digit millisecond reads. What fits?", [("Amazon DynamoDB", "Correct."),("Amazon RDS Multi-AZ","No."),("Amazon Neptune","No."),("Amazon EFS","No.")], "a", "DynamoDB is purpose-built for serverless key-value/document workloads.", D+"amazondynamodb/latest/developerguide/Introduction.html"),
"SAAC03-4.4": ("Which route choice reduces cross-AZ and internet transfer cost for private AWS service access?", [("VPC endpoints or PrivateLink", "Correct."),("Public internet routes","No."),("Additional NAT gateways in every AZ","No."),("Route 53 public resolver only","No.")], "a", "Private endpoints keep traffic on the AWS network and can avoid internet/NAT data paths.", D+"vpc/latest/privatelink/privatelink-access-aws-services.html")
}

for objective, (stem, opts, correct, expl, doc) in QUESTION_DATA.items():
    qa(objective, stem, opts, correct, expl, doc)

# Topic 1: IAM and AWS CLI - dedicated knowledge and scenario questions.
IAM_CLI_QUESTIONS = {
"SAAC03-1.1": [
    ("Which AWS CLI command confirms the active account and principal?", [("aws sts get-caller-identity", "Correct."),("aws iam get-account-summary","No."),("aws s3 ls","No."),("aws configure list-profiles","No.")], "a", "STS returns the account, ARN and session identity.", D+"IAM/latest/UserGuide/id_credentials_temp.html"),
    ("An application on EC2 must read objects from S3. What credential design is preferred?", [("Attach an IAM role to the instance", "Correct."),("Store a permanent IAM user access key in /tmp","No."),("Give every developer the root password","No."),("Use a security group to grant identity access","No.")], "a", "An instance role provides temporary credentials through instance metadata.", D+"AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html"),
    ("Which statement about IAM policy evaluation is correct?", [("An explicit Deny always overrides an Allow", "Correct."),("An Allow always overrides an explicit Deny","No."),("SCPs grant permissions by themselves","No."),("IAM roles do not need a trust policy","No.")], "a", "Explicit deny is evaluated before final authorization; an SCP limits the maximum available permissions.", D+"IAM/latest/UserGuide/reference_policies_evaluation-logic.html"),
    ("A company wants employees to sign in once and receive temporary AWS account access. What should they use?", [("IAM Identity Center permission sets", "Correct."),("One shared root account","No."),("One access key per employee","No."),("A network ACL","No.")], "a", "Identity Center centralizes workforce identity and assigns temporary permission sets.", D+"singlesignon/latest/userguide/what-is.html"),
    ("A CLI script fails with ExpiredToken. What is the first recovery step?", [("Refresh or re-authenticate the temporary credential source", "Correct."),("Disable IAM authorization","No."),("Add the command to a security group","No."),("Use the root access key","No.")], "a", "Temporary credentials and SSO sessions expire; re-authenticate or assume the role again.", D+"cli/latest/userguide/cli-configure-sso.html"),
    ("Which CLI expression selects InstanceId and State fields from EC2 output?", [("--query 'Reservations[].Instances[].{ID:InstanceId,State:State.Name}'", "Correct."),("--output deny","No."),("--role-arn as an EC2 output","No."),("--scp evaluate","No.")], "a", "JMESPath query expressions reshape and filter returned JSON fields.", D+"cli/latest/userguide/use-cli-parameters.html"),
]
}
for objective, items in IAM_CLI_QUESTIONS.items():
    for stem, opts, correct, expl, doc in items:
        qa(objective, stem, opts, correct, expl, doc)

# Reset generated SAA data so this topic replaces earlier topic-one content instead of accumulating stale entries.
SAA_CUR = CUR / E
(SAA_CUR / "questions.json").write_text("[]\n", encoding="utf-8")
(SAA_CUR / "lessons" / "saa-secure-access.json").unlink(missing_ok=True)

# Second applied/scenario assessment for every task statement.
SECOND = {
"SAAC03-1.1": ("A new AWS account is compromised through a shared root password. What should the security team do first?", [("Secure root with MFA and eliminate shared credentials", "Correct."),("Create more root access keys","No."),("Disable IAM","No."),("Attach an instance profile to root","No.")], "a", "Protect root, assign individual identities and use federation or roles.", D+"IAM/latest/UserGuide/root-user-best-practices.html"),
"SAAC03-1.2": ("An application tier only needs outbound access to AWS KMS and S3. What can reduce public internet exposure?", [("VPC endpoints and private routes", "Correct."),("Add public IP addresses","No."),("Open port 22 from the internet","No."),("Use DNS only","No.")], "a", "Gateway or interface endpoints keep service traffic private.", D+"vpc/latest/privatelink/privatelink-access-aws-services.html"),
"SAAC03-1.3": ("A key must be used only by an application role and only for encryption/decryption. What should be configured?", [("Least-privilege key and IAM policy grants", "Correct."),("Public KMS key policy","No."),("A security group allow-all rule","No."),("CloudFront origin access","No.")], "a", "Separate key and IAM authorization with narrow actions and principals.", D+"kms/latest/developerguide/key-policies.html"),
"SAAC03-2.1": ("Traffic arrives in bursts and an EC2 worker may be unavailable. Which design decouples processing?", [("SQS buffer between producers and workers", "Correct."),("Direct synchronous HTTP calls","No."),("A single worker in one AZ","No."),("A write-only cache","No.")], "a", "A queue decouples producers and consumers and absorbs bursts.", D+"AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html"),
"SAAC03-2.2": ("Which architecture survives a complete Regional outage for a mission-critical workload?", [("Second Region with replicated data and failover", "Correct."),("More AZs in the failed Region","No."),("A larger instance","No."),("A lifecycle policy","No.")], "a", "Multi-Region architecture is required for Regional disaster recovery.", D+"wellarchitected/latest/reliability-pillar/rel-resilient-here.html"),
"SAAC03-3.1": ("An archive of 20 TB is infrequently read and must remain in multiple AZs. Which service fits?", [("Amazon S3", "Correct."),("Amazon EBS for every object","No."),("Instance store","No."),("Amazon FSx Lustre only","No.")], "a", "S3 is durable, scalable object storage with class options for archive use.", D+"AmazonS3/latest/userguide/Welcome.html"),
"SAAC03-3.2": ("A workload needs custom Linux packages and full OS control. Which compute choice is appropriate?", [("Amazon EC2", "Correct."),("AWS Lambda","No."),("AWS Fargate without OS access","No."),("Amazon S3","No.")], "a", "EC2 provides virtual server OS control.", D+"AWSEC2/latest/UserGuide/concepts.html"),
"SAAC03-3.3": ("An application needs in-memory session storage with low latency and transient failure tolerance. What fits?", [("Amazon ElastiCache", "Correct."),("Amazon S3","No."),("Amazon EBS snapshots","No."),("Route 53 health checks","No.")], "a", "ElastiCache provides managed in-memory caching.", D+"AmazonElastiCache/latest/dg/WhatIs.html"),
"SAAC03-3.4": ("A hybrid network has 100 VPCs and on-premises routes. Which hub simplifies routing?", [("AWS Transit Gateway", "Correct."),("A separate VPC peering pair for every link","No."),("AWS Shield","No."),("An internet gateway for every route","No.")], "a", "Transit Gateway provides a centralized hub-and-spoke topology.", D+"vpc/latest/tgw/what-is-transit-gateway.html"),
"SAAC03-3.5": ("Batch data in CSV format must become partitioned Parquet in a data lake. Which service is appropriate?", [("AWS Glue", "Correct."),("Amazon Route 53","No."),("AWS WAF","No."),("Amazon EBS","No.")], "a", "Glue catalogs and transforms data for analytics.", D+"glue/latest/dg/what-is-glue.html"),
"SAAC03-4.1": ("The team uploads many small objects and rarely reads them. How can storage cost be reduced automatically?", [("Lifecycle transitions to cheaper infrequent/archive classes", "Correct."),("Keep every object in S3 Standard forever","No."),("Copy to EBS gp3","No."),("Enable public access","No.")], "a", "Lifecycle policies transition or expire objects based on age.", D+"AmazonS3/latest/userguide/object-lifecycle-mgmt.html"),
"SAAC03-4.2": ("Steady production EC2 usage is predictable for three years. Which option usually maximizes savings?", [("Compute Savings Plans or appropriate Reserved Instances", "Correct."),("Only Spot Instances","No."),("Only On-Demand","No."),("Dedicated Hosts by default","No.")], "a", "Committed-use pricing discounts steady, predictable compute.", D+"savingsplans/latest/userguide/what-is-savings-plans.html"),
"SAAC03-4.3": ("A database has predictable 24/7 moderate traffic and automatic backups. Which design avoids overbuying capacity?", [("Right-size provisioned capacity and use read replicas where needed", "Correct."),("Choose the largest instance","No."),("Use no backups","No."),("Replicate every account globally","No.")], "a", "Capacity planning and read replicas meet demand without overprovisioning.", D+"AmazonRDS/latest/UserGuide/CHAP_BestPractices.html"),
"SAAC03-4.4": ("Users in one AWS Region access S3 over the internet but the workload can use private addressing. What can reduce transfer cost and exposure?", [("Gateway or interface VPC endpoints", "Correct."),("Public NAT for every request","No."),("Global accelerator for every private request","No."),("A public bucket for every object","No.")], "a", "VPC endpoints provide private service access and avoid public egress paths.", D+"vpc/latest/privatelink/privatelink-access-aws-services.html"),
}
for objective, (stem, opts, correct, expl, doc) in SECOND.items():
    qa(objective, stem, opts, correct, expl, doc)
