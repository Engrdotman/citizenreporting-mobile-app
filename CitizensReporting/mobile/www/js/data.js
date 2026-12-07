(function (root) {
    "use strict";

    root.CitizensData = {
        categories: ["All reports", "Accident", "Fighting", "Rioting", "Other"],
        reports: [
            {
                id: "sample-1", title: "Road accident near the roundabout", category: "Accident",
                description: "Two vehicles have collided by the east entrance. Traffic is moving slowly; please approach with care.",
                location: "Unity Roundabout, Ikeja", coordinates: "6.6018, 3.3515", time: "12 min ago", tone: "rose", initials: "OA"
            },
            {
                id: "sample-2", title: "Street light out on Market Road", category: "Other",
                description: "The street is very dark between the bus stop and the market entrance this evening.",
                location: "Market Road, Yaba", coordinates: "6.5095, 3.3711", time: "38 min ago", tone: "gold", initials: "TM"
            },
            {
                id: "sample-3", title: "Crowd gathering by the bus station", category: "Fighting",
                description: "A disagreement has drawn a crowd near the station entrance. No injuries have been reported.",
                location: "Ojota Bus Station", coordinates: "6.5877, 3.3842", time: "1 hr ago", tone: "violet", initials: "IK"
            },
            {
                id: "sample-4", title: "Water on the road after heavy rain", category: "Other",
                description: "The right lane is partly flooded after the last rainfall. Smaller vehicles may need to use caution.",
                location: "Adeola Odeku Street, Victoria Island", coordinates: "6.4281, 3.4219", time: "2 hrs ago", tone: "blue", initials: "AB"
            }
        ]
    };
})(window);
