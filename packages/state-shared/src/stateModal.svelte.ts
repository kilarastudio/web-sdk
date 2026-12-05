type ModalEmpty = null;

type ModalError = {
	name: 'error';
	error: any;
};

type ModalBetMenu = {
	name: 'betAmountMenu';
};

type ModalBuyBonus = {
	name: 'buyBonus';
};

type ModalBuyBonusConfirm = {
	name: 'buyBonusConfirm';
};

type ModalAutoSpin = {
	name: 'autoSpin';
};

type ModalAutoSpinMessage = {
	name: 'autoSpinMessage';
	message:
		'insufficientFunds' | 'lossLimitReached' | 'singleWinLimitReached' | 'profitLimitReached';
};

// the paytable, the rules and the version, in one sheet
type ModalInfo = {
	name: 'info';
};

type ModalSettings = {
	name: 'settings';
};

type ModalReplay = {
	name: 'replay';
};

type Modal =
	| ModalEmpty
	| ModalError
	| ModalBetMenu
	| ModalBuyBonus
	| ModalBuyBonusConfirm
	| ModalAutoSpin
	| ModalAutoSpinMessage
	| ModalInfo
	| ModalSettings
	| ModalReplay;

export const stateModal = $state({
	modal: null as Modal,
});
