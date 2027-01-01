/** Any usual way of writing an Indian mobile number. The server has the last word (backend/store/phone.py). */
export const isIndianMobile = (value: string) => /^0*(?:91)?0*[6-9]\d{9}$/.test(value.replace(/[^\p{L}\p{N}]/gu, ""));
