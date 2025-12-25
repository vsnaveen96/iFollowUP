export const calculateNextDate = (currentDateStr: string, recurrenceType: string): string => {
    const date = new Date(currentDateStr);
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    
    let nextDate = new Date(date);
    if (recurrenceType === 'Daily') nextDate.setDate(day + 1);
    else if (recurrenceType === 'Weekly') nextDate.setDate(day + 7);
    else if (recurrenceType === 'Monthly') nextDate.setMonth(month + 1);
    else if (recurrenceType === 'Yearly') nextDate.setFullYear(year + 1);
    
    const nYear = nextDate.getFullYear();
    const nMonth = String(nextDate.getMonth() + 1).padStart(2, '0');
    const nDay = String(nextDate.getDate()).padStart(2, '0');
    const nHours = String(hours).padStart(2, '0');
    const nMinutes = String(minutes).padStart(2, '0');
    
    return `${nYear}-${nMonth}-${nDay}T${nHours}:${nMinutes}`;
};
