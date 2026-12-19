# Bankshot Bandit · orchestrator handoff

Open this repository as its own project in T3 Code. Select Astra 6.3 in a fresh thread and paste the prompt below.

```text
Orchestrate Bankshot Bandit in Kodade/bankshot-bandit. Work only in this checkout.
Read AGENTS.md, README.md, DESIGN.md, docs/PLAN.md and the current GitHub issues.
Verify the branch and run scripts/accept.sh before editing. Install dependencies with npm ci first.
Start with the first unfinished milestone. At handoff it is M1, First bank.

Play one Copper Spur table. Aim, bank off a rail, pocket a marked token, scratch and retry within a fixed shot budget.

Use the Copper Spur example in DESIGN.md to test the bank around the brass post. The 42.086° reference used one cushion. Verify the guide and shot with actual pocket jaws and sensors before tuning the challenge.

Test a grazing cushion, one bank into a target, a scratch, a missed shot and a reset while rolling. Reproduce a shot from initial positions and impulse.

Own integration and final verification. Keep independent worker changes in separate worktrees if delegating. Extend automated checks and play the result. Document controls, repeatable test steps, evidence and any unverified behavior. Review the full diff and include the test plan in the milestone PR. Follow the owner's merge workflow. Leave releases and deployments for explicit approval.
```

[Open issues](https://github.com/Kodade/bankshot-bandit/issues) · [Build plan](PLAN.md) · [Design guide](../DESIGN.md) · [Acceptance script](../scripts/accept.sh)
