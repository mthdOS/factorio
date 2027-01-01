import { createThreadDialog } from "../../thread/overlay-retention";

export const guestShareDialog = createThreadDialog("guest-share:dialog-thread");
export const openGuestShareDialog = guestShareDialog.open;
