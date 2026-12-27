const PREFIX='gameshub.realism.';
export const highLoadStorage={
 getItem(key){return localStorage.getItem(PREFIX+key)},
 setItem(key,value){localStorage.setItem(PREFIX+key,value)},
 removeItem(key){localStorage.removeItem(PREFIX+key)}
};
