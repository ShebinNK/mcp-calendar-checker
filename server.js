import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { google } from "googleapis";
import dotenv from "dotenv";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

dotenv.config();

// create the MCP server
const server = new McpServer({
  name: "Shebin's Calendar",
  version: "1.0.0",
  description: "A simple MCP server",
});

// tool function to get the calendar data by date
async function getMyCalendarDataByDate(date) {
  const calendar = google.calendar({
    version: "v3",
    auth: process.env.GOOGLE_PUBLIC_API_KEY,
  });

  //calculate the start and end of the day
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setUTCDate(end.getUTCDate() + 1);

  try {
    const res = await calendar.events.list({
      calendarId: process.env.CALENDAR_ID,
      timeMin: start.toISOString(),
      timeMax: end.toISOString(),
      maxResults: 10,
      singleEvents: true,
      orderBy: "startTime",
    });

    const events = res.data.items || [];
    const meetings = events.map((ev) => {
      const start = ev.start.dateTime || ev.start.date;
      return `${ev.summary} at ${start}`;
    });
    if (meetings.length > 0) {
      return meetings;
    } else {
      return {
        meetings: [],
      };
    }
  } catch (error) {
    return {
      error: error.message,
    };
  }
}

// register the tool to MCP
server.tool(
  "getMyCalendarDataByDate",
  {
    date: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid date format. Date provide a valid date string",
    }),
  },
  async ({ date }) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(await getMyCalendarDataByDate(date)),
        },
      ],
    };
  }
);

// set transfort
async function init() {
  const transfort = new StdioServerTransport();
  await server.connect(transfort);
}

// initialize the server
init();


