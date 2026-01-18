import React, { useState, useEffect } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

const API_URL = 'http://localhost:5000/api/days';

const MilkTracker = () => {
  const [days, setDays] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    fetchDays();
  }, [currentMonth]);

  const fetchDays = async () => {
    let dbDays = [];
    try {
      const response = await axios.get(API_URL, { timeout: 5000 });
      dbDays = response.data;
    } catch (error) {
      console.error('Error fetching days (might be offline or db issue), using defaults:', error.message);
    }

    // Generate all dates for the current month
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const numDays = new Date(year, month + 1, 0).getDate();

    const monthDays = [];
    for (let i = 1; i <= numDays; i++) {
      const date = new Date(year, month, i);
      date.setUTCHours(0, 0, 0, 0); // Normalize

      // Find existing data for this date
      const existing = dbDays.find(d => {
          const dDate = new Date(d.date);
          dDate.setUTCHours(0, 0, 0, 0);
          return dDate.getTime() === date.getTime();
      });

      monthDays.push({
        date: date,
        milkTaken: existing ? existing.milkTaken : false,
        price: existing ? existing.price : 0,
      });
    }
    setDays(monthDays);
  };

  const updateDay = async (date, updates) => {
    try {
      // Optimistic UI update
      setDays(prevDays => prevDays.map(d =>
        d.date.getTime() === date.getTime() ? { ...d, ...updates } : d
      ));

      await axios.post(API_URL, {
        date: date.toISOString(),
        ...updates
      });
    } catch (error) {
      console.error('Error updating day:', error);
      fetchDays(); // Revert on error
    }
  };

  const handleMilkChange = (date, checked) => {
    updateDay(date, { milkTaken: checked });
  };

  const handlePriceChange = (date, price) => {
    updateDay(date, { price: parseFloat(price) || 0 });
  };

  const calculateTotal = () => {
    return days.reduce((acc, day) => acc + (day.price || 0), 0);
  };

  const exportToExcel = () => {
    const dataToExport = days.map(day => ({
      Date: day.date.toLocaleDateString(),
      'Milk Taken': day.milkTaken ? 'Yes' : 'No',
      Price: day.price
    }));

    // Add total row
    dataToExport.push({
      Date: 'Total',
      'Milk Taken': '',
      Price: calculateTotal()
    });

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Milk Report');
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    saveAs(data, `milk_report_${currentMonth.getMonth() + 1}_${currentMonth.getFullYear()}.xlsx`);
  };

  return (
    <div className="container">
      <h1>Milk Tracker - {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</h1>

      <div className="controls">
          <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))}>Previous Month</button>
          <button onClick={() => setCurrentMonth(new Date())}>Current Month</button>
          <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))}>Next Month</button>
          <button onClick={exportToExcel} style={{ marginLeft: '20px' }}>Download Excel</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Milk Taken</th>
            <th>Price</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr
              key={day.date.toISOString()}
              style={{ backgroundColor: day.milkTaken ? '#d4edda' : '#f8d7da' }}
            >
              <td>{day.date.toLocaleDateString()}</td>
              <td>
                <input
                  type="checkbox"
                  checked={day.milkTaken}
                  onChange={(e) => handleMilkChange(day.date, e.target.checked)}
                />
              </td>
              <td>
                <input
                  type="number"
                  value={day.price}
                  onChange={(e) => handlePriceChange(day.date, e.target.value)}
                />
              </td>
            </tr>
          ))}
          <tr className="total-row">
            <td colSpan="2">Total</td>
            <td>{calculateTotal()}</td>
          </tr>
        </tbody>
      </table>

      <style>{`
        .container {
            font-family: sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        .controls {
            margin-bottom: 20px;
        }
        button {
            padding: 8px 16px;
            margin-right: 10px;
            cursor: pointer;
        }
        table {
            width: 100%;
            border-collapse: collapse;
        }
        th, td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: center;
        }
        th {
            background-color: #f2f2f2;
        }
        .total-row {
            font-weight: bold;
            background-color: #e2e3e5;
        }
        input[type="number"] {
            width: 80px;
            padding: 5px;
        }
      `}</style>
    </div>
  );
};

export default MilkTracker;
