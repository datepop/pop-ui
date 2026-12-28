/** 링크 카드에 표시할 문구를 반환한다. 문구가 비었거나 공백뿐이면 URL을 문구로 쓴다. */
export const getLinkText = (text: string, href: string): string => (text.trim() ? text : href);
