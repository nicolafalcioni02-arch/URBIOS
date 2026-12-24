// Come si chiama il professionista a cui si scrive (dai dati arrivati col piano).
export const nomeDi = (s) => s?.nome || 'il professionista';
export const aChi = (s) => (s?.nome ? 'a ' + s.nome : 'al professionista');
export const telBello = (t) => (t ? '+' + String(t).replace(/^39(\d{3})(\d{3})(\d+)$/, '39 $1 $2 $3') : '');
