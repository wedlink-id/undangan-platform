/** State formulir ulasan (dipisah dari berkas "use server"). */
export interface ReviewFormState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Record<string, string>;
}

export const INITIAL_REVIEW_STATE: ReviewFormState = { status: 'idle' };
