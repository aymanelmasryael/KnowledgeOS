# Contributing to KnowledgeOS

## Architecture Freeze

KnowledgeOS v1.0 is in Architecture Freeze. All architectural changes must go through the ADR/RFC process.

## Development Process

### 1. Fork & Branch

```bash
git checkout -b feature/my-feature
```

### 2. Make Changes

- Follow coding standards in `docs/implementation/`
- Write tests for all new functionality
- Update documentation as needed

### 3. Validate

```bash
npm run lint        # Linting
npm run typecheck   # Type checking
npm run build       # Build all packages
npm test            # Run all tests
```

### 4. Submit PR

- Reference any related ADRs or RFCs
- Include test coverage for new code
- Update documentation if needed

## Architectural Changes

If your change deviates from the v1.0 specification:

1. Create an ADR using `docs/adr/template.md`
2. Reference the ADR in your PR
3. Get approval from the Architecture Review Board

## Coding Standards

- TypeScript for core platform
- 2-space indentation
- Double quotes for strings
- Explicit return types on public functions
- No `any` types
- 80% test coverage minimum

## Testing

- Unit tests for all public interfaces
- Integration tests for subsystem interactions
- Conformance tests for specification compliance

## Commit Messages

```
type(scope): description

Examples:
feat(kernel): add event bus implementation
fix(persistence): resolve transaction isolation issue
docs(adr): add ADR for caching strategy
test(graph): add traversal conformance tests
```

## Questions?

Open an issue or contact the maintainers.
