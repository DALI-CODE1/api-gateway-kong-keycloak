export function calculateAge(birthDateInput: Date | string): number {
  const birthDate = new Date(birthDateInput);
  
  if (isNaN(birthDate.getTime())) {
    throw new Error("Invalid birth date provided");
  }

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  
  // Check if the birthday has occurred yet this year
  const monthDifference = today.getMonth() - birthDate.getMonth();
  const dayDifference = today.getDate() - birthDate.getDate();

  if (monthDifference < 0 || (monthDifference === 0 && dayDifference < 0)) {
    age--;
  }

  return age;
}