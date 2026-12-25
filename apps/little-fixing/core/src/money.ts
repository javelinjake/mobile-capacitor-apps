/** Money the way it is written everywhere: "£1,284". There are no pennies in the village. */
export const pounds = (money: number) => `£${String(money).replace(/\B(?=(\d{3})+$)/g, ',')}`
