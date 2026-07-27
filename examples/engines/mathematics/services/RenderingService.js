/* ═══════════════════════════════════════════════════════════════
   AEL Mathematics Engine — Rendering Service v1.1
   
   Handles rendering preparation for mathematical objects.
   Fully integrated with Core Knowledge Object Runtime.
   
   Phase 6.5 — Rendering Implementation
   ═══════════════════════════════════════════════════════════════ */

import { NotationSystem, RenderFormat, MathObjectType } from '../types/index.js';

export class RenderingService {
    #runtime;
    #logger;

    constructor(runtime, logger) {
        this.#runtime = runtime;
        this.#logger = logger;
    }

    // ─── renderFormula ───────────────────────────────────

    renderFormula(id, notation = NotationSystem.UNICODE) {
        const object = this.#runtime.get(id);
        if (!object) {
            this.#logger.warn('RenderingService', `Formula not found: ${id}`);
            return null;
        }

        if (object.type !== MathObjectType.FORMULA) {
            this.#logger.warn('RenderingService', `Object ${id} is not a formula`);
            return null;
        }

        const expression = object.data.expression || '';
        const variables = object.data.variables || [];

        const rendered = this.#renderExpression(expression, notation);
        const renderedVariables = this.#renderVariables(variables, notation);

        return {
            rendered,
            notation,
            variables: renderedVariables
        };
    }

    // ─── renderSymbol ────────────────────────────────────

    renderSymbol(symbol, notation = NotationSystem.UNICODE) {
        if (!symbol || typeof symbol !== 'string') {
            this.#logger.warn('RenderingService', 'Invalid symbol input');
            return null;
        }

        // Try to find the symbol in the runtime
        const symbolObj = this.#findSymbol(symbol);
        
        const rendered = this.#renderSymbolCharacter(symbol, notation);
        const name = symbolObj?.data?.name || symbol;
        const meaning = symbolObj?.data?.meanings?.[0] || '';

        return {
            rendered,
            notation,
            name,
            meaning
        };
    }

    // ─── renderProof ─────────────────────────────────────

    renderProof(proofId, format = RenderFormat.PLAIN_TEXT) {
        const object = this.#runtime.get(proofId);
        if (!object) {
            this.#logger.warn('RenderingService', `Proof not found: ${proofId}`);
            return null;
        }

        if (object.type !== MathObjectType.PROOF) {
            this.#logger.warn('RenderingService', `Object ${proofId} is not a proof`);
            return null;
        }

        const steps = object.data.steps || [];
        const method = object.data.method || null;
        const stepCount = steps.length;

        const rendered = this.#renderProofSteps(steps, format, method);

        return {
            rendered,
            format,
            stepCount,
            method
        };
    }

    // ─── renderTheorem ───────────────────────────────────

    renderTheorem(theoremId, format = RenderFormat.PLAIN_TEXT) {
        const object = this.#runtime.get(theoremId);
        if (!object) {
            this.#logger.warn('RenderingService', `Theorem not found: ${theoremId}`);
            return null;
        }

        if (object.type !== MathObjectType.THEOREM) {
            this.#logger.warn('RenderingService', `Object ${theoremId} is not a theorem`);
            return null;
        }

        const statement = object.data.statement || '';
        const proofs = object.data.proofs || [];
        const proofCount = proofs.length;

        const renderedStatement = this.#renderStatement(statement, format);
        const metadata = {
            domain: object.classification?.domain || null,
            subdomain: object.classification?.subdomain || null,
            status: object.identity?.status || null,
            conditions: object.data.conditions || [],
            conclusions: object.data.conclusions || []
        };

        return {
            statement: renderedStatement,
            metadata,
            proofCount,
            format
        };
    }

    // ─── parseSymbol ─────────────────────────────────────

    parseSymbol(input, notation = NotationSystem.UNICODE) {
        if (!input || typeof input !== 'string') {
            this.#logger.warn('RenderingService', 'Invalid input for parseSymbol');
            return null;
        }

        // Try to find the symbol in the runtime
        const symbolObj = this.#findSymbolByNotation(input, notation);
        
        if (symbolObj) {
            return {
                symbol: symbolObj.data.symbol,
                name: symbolObj.data.name,
                unicode: symbolObj.data.unicode || null,
                latex: symbolObj.data.latex || null,
                meanings: symbolObj.data.meanings || [],
                domain: symbolObj.classification?.domain || null
            };
        }

        // If not found, create a basic symbol object
        return {
            symbol: input,
            name: input,
            unicode: notation === NotationSystem.UNICODE ? input : null,
            latex: notation === NotationSystem.LATEX ? input : null,
            meanings: [],
            domain: null
        };
    }

    // ─── Internal Helpers ────────────────────────────────

    #renderExpression(expression, notation) {
        if (!expression) return '';

        switch (notation) {
            case NotationSystem.UNICODE:
                return this.#toUnicode(expression);
            case NotationSystem.LATEX:
                return this.#toLatex(expression);
            case NotationSystem.MATHML:
                return this.#toMathML(expression);
            case NotationSystem.ASCII:
                return this.#toASCII(expression);
            case NotationSystem.UNICODE_MATH:
                return this.#toUnicodeMath(expression);
            default:
                return expression;
        }
    }

    #toUnicode(expression) {
        // Convert ASCII math symbols to Unicode
        return expression
            .replace(/\*/g, '×')
            .replace(/\//g, '÷')
            .replace(/<=/g, '≤')
            .replace(/>=/g, '≥')
            .replace(/!=/g, '≠')
            .replace(/->/g, '→')
            .replace(/<-/g, '←')
            .replace(/=>/g, '⇒')
            .replace(/<=>/g, '⇔')
            .replace(/\+/g, '+')
            .replace(/-/g, '−');
    }

    #toLatex(expression) {
        // Convert to LaTeX format
        return expression
            .replace(/\*/g, '\\cdot ')
            .replace(/\//g, '\\frac{}{}')
            .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
            .replace(/(\d+)\^(\d+)/g, '$1^{$2}')
            .replace(/(\d+)_(\d+)/g, '$1_{$2}')
            .replace(/pi/g, '\\pi')
            .replace(/alpha/g, '\\alpha')
            .replace(/beta/g, '\\beta')
            .replace(/gamma/g, '\\gamma')
            .replace(/delta/g, '\\delta')
            .replace(/theta/g, '\\theta')
            .replace(/sigma/g, '\\sigma')
            .replace(/omega/g, '\\omega')
            .replace(/infty/g, '\\infty')
            .replace(/sum/g, '\\sum')
            .replace(/prod/g, '\\prod')
            .replace(/int/g, '\\int');
    }

    #toMathML(expression) {
        // Convert to MathML format
        return `<math><mrow><mi>${expression}</mi></mrow></math>`;
    }

    #toASCII(expression) {
        // Convert to ASCII format
        return expression
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/≤/g, '<=')
            .replace(/≥/g, '>=')
            .replace(/≠/g, '!=')
            .replace(/→/g, '->')
            .replace(/←/g, '<-')
            .replace(/⇒/g, '=>')
            .replace(/⇔/g, '<=>')
            .replace(/−/g, '-');
    }

    #toUnicodeMath(expression) {
        // Convert to Unicode Math Symbols format
        return expression
            .replace(/\*/g, '⋅')
            .replace(/\//g, '∕')
            .replace(/<=/g, '⩽')
            .replace(/>=/g, '⩾')
            .replace(/!=/g, 'neq')
            .replace(/->/g, '⟶')
            .replace(/<-/g, '⟵')
            .replace(/=>/g, '⟹')
            .replace(/<=>/g, '⟺');
    }

    #renderVariables(variables, notation) {
        return variables.map(v => ({
            symbol: this.#renderSymbolCharacter(v.symbol, notation),
            name: v.name || '',
            description: v.description || ''
        }));
    }

    #renderSymbolCharacter(symbol, notation) {
        if (!symbol) return '';

        switch (notation) {
            case NotationSystem.UNICODE:
                return symbol;
            case NotationSystem.LATEX:
                return `$${symbol}$`;
            case NotationSystem.MATHML:
                return `<mi>${symbol}</mi>`;
            case NotationSystem.ASCII:
                return symbol;
            case NotationSystem.UNICODE_MATH:
                return symbol;
            default:
                return symbol;
        }
    }

    #renderProofSteps(steps, format, method) {
        if (!steps || steps.length === 0) {
            return 'No proof steps available.';
        }

        switch (format) {
            case RenderFormat.LATEX:
                return this.#renderStepsLatex(steps, method);
            case RenderFormat.HTML:
                return this.#renderStepsHTML(steps, method);
            case RenderFormat.MARKDOWN:
                return this.#renderStepsMarkdown(steps, method);
            case RenderFormat.PLAIN_TEXT:
                return this.#renderStepsPlainText(steps, method);
            case RenderFormat.JSON:
                return JSON.stringify({ steps, method }, null, 2);
            default:
                return this.#renderStepsPlainText(steps, method);
        }
    }

    #renderStepsLatex(steps, method) {
        let result = '\\begin{proof}';
        if (method) {
            result += ` [${method}]`;
        }
        result += '\n';
        
        steps.forEach((step, index) => {
            result += `\\step{${index + 1}} {${step.statement || ''}}`;
            if (step.justification) {
                result += ` {${step.justification}}`;
            }
            result += '\n';
        });
        
        result += '\\end{proof}';
        return result;
    }

    #renderStepsHTML(steps, method) {
        let result = '<div class="proof">';
        if (method) {
            result += `<div class="proof-method">Method: ${method}</div>`;
        }
        result += '<ol class="proof-steps">';
        
        steps.forEach(step => {
            result += '<li class="proof-step">';
            result += `<span class="statement">${step.statement || ''}</span>`;
            if (step.justification) {
                result += `<span class="justification"> (${step.justification})</span>`;
            }
            result += '</li>';
        });
        
        result += '</ol></div>';
        return result;
    }

    #renderStepsMarkdown(steps, method) {
        let result = '';
        if (method) {
            result += `**Method:** ${method}\n\n`;
        }
        
        steps.forEach((step, index) => {
            result += `${index + 1}. ${step.statement || ''}`;
            if (step.justification) {
                result += ` *(${step.justification})*`;
            }
            result += '\n';
        });
        
        return result;
    }

    #renderStepsPlainText(steps, method) {
        let result = '';
        if (method) {
            result += `Method: ${method}\n\n`;
        }
        
        steps.forEach((step, index) => {
            result += `${index + 1}. ${step.statement || ''}`;
            if (step.justification) {
                result += ` (${step.justification})`;
            }
            result += '\n';
        });
        
        return result;
    }

    #renderStatement(statement, format) {
        if (!statement) return '';

        switch (format) {
            case RenderFormat.LATEX:
                return `$${statement}$`;
            case RenderFormat.HTML:
                return `<p class="theorem-statement">${statement}</p>`;
            case RenderFormat.MARKDOWN:
                return `**${statement}**`;
            case RenderFormat.PLAIN_TEXT:
                return statement;
            case RenderFormat.JSON:
                return JSON.stringify({ statement });
            default:
                return statement;
        }
    }

    #findSymbol(symbol) {
        const results = this.#runtime.query({
            type: MathObjectType.SYMBOL,
            'data.symbol': symbol
        });
        return results.length > 0 ? results[0] : null;
    }

    #findSymbolByNotation(input, notation) {
        let filter = {};
        
        switch (notation) {
            case NotationSystem.UNICODE:
                filter = { 'data.symbol': input };
                break;
            case NotationSystem.LATEX:
                filter = { 'data.latex': input };
                break;
            case NotationSystem.ASCII:
                filter = { 'data.symbol': input };
                break;
            default:
                filter = { 'data.symbol': input };
        }

        const results = this.#runtime.query({
            type: MathObjectType.SYMBOL,
            ...filter
        });
        
        return results.length > 0 ? results[0] : null;
    }
}
