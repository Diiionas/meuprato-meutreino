import '@testing-library/jest-dom/vitest';

// jsdom não implementa rolagem (os testes de domínio rodam em Node, sem DOM)
if (typeof Element !== 'undefined') Element.prototype.scrollIntoView = () => {};
