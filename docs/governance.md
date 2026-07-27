# Governance Process

## Architecture Decision Records (ADRs)

ADRs capture permanent architectural decisions. Every deviation from the v1.0 specification requires an ADR.

### Process

1. Create a new file in `docs/adr/` using `template.md`
2. Number sequentially: `0002-feature-name.md`
3. Fill in all sections
4. Submit for review
5. Update status to "Accepted" after approval

### When to Create an ADR

- Deviating from the v1.0 specification
- Making a significant design decision
- Choosing between multiple implementation approaches
- Changing a previously accepted decision

## Request for Comments (RFCs)

RFCs propose changes to the architecture. They are used for future versions or significant modifications.

### Process

1. Create a new file in `docs/rfc/` using `template.md`
2. Number sequentially: `0001-feature-name.md`
3. Fill in all sections
4. Submit for review
5. Update status based on feedback

### When to Create an RFC

- Proposing a new feature
- Modifying the architecture for v1.1+
- Significant changes to public APIs
- New subsystem or major subsystem changes

## Conformance

All implementations must pass the conformance checklist in `docs/conformance/checklist.md`.

### Enforcement

- CI/CD pipeline validates conformance
- Code review checks for ADR reference on deviations
- Conformance test suite validates against specification
