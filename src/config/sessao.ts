// export const DURACAO_SESSAO_S = 15;        // TESTE. Produção: 3 * 60 * 60
// export const EXTENSAO_S = 60;              // TESTE. Produção: 60 * 60
// export const MAX_SESSAO_S = 8 * 60 * 60;   // teto: nunca passa de 8h a partir de agora
// export const COOKIE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

// export const agoraSeg = () => Math.floor(Date.now() / 1000);


export const DURACAO_SESSAO_S = 15; // 15 segundos
export const EXTENSAO_S = 15;       // 15 segundos
export const MAX_SESSAO_S = 15;    // máximo de 15 segundos
export const COOKIE_MAX_AGE_MS = 15 * 1000;

export const agoraSeg = () => Math.floor(Date.now() / 1000);