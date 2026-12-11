const SKINS: Record<string, string> = {
	black: 'swan-skin-black',
	gold: 'swan-skin-gold',
	aurora: 'swan-skin-aurora',
	ghost: 'swan-skin-ghost'
};

export const skinClass = (skin: string | null | undefined) => (skin && SKINS[skin]) || '';
