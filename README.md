# CSE 6242 Project - Data Driven Crop Prediction Based on Climate Change

# Prerequisites
To run the entire application the following software and resources must be downloaded and available.

1. Docker Desktop
    The backend (FastAPI + Uvicorn + Gunicorn) runs inside a Docker container to ensure consistent execution on all systems.
	 - Download: https://www.docker.com/products/docker-desktop/
	 - Have the Docker daemon running before starting the backend server.
    
2. Node.js (v18+) and npm
    The frontend is a React + Vite application that runs via a local development server.

    Download Node.js (includes npm):
    https://nodejs.org/en


3. Amazon RDS Credentials
    IMPORTANT NOTE: In order to run and interact with the application, you will need access to the database. The application directly connects the RDS database in AWS. But in order to connect to the database, your IP must be whitelsited. Please reach out to nirmalfrancisxavier@gatech.edu (404-9343323) to get your IP whitelisted.


### Optional: Checking database connectivity


1. To verify a connection to the database, you may do this through your choice of database GUI application or you may do so through the terminal/command line. ** Please run the following steps only if you cannot connect the the database in the app** 

     - username: cse_6242_instructor
     - password: cse6242

     To connect to our database you will need the following information down below:

      - endpoint: cse6242db.ct4oiyksy2ip.us-east-2.rds.amazonaws.com
      - Port: 5432
      - Db_name: postgres
      - user: (username listed above)
      - password: (password listed above)
    
     We highly recommend using DBeaver as a GUI application to verify connection to the database (Download instructions can be found here: https://dbeaver.io/download/)

    If you choose to connect through the terminal/command line, please make sure postgresql-client is installed (The command to install is: sudo apt install postgresql-client). Once it is installed you may connect using the following command: 
    psql -h [DB-ENDPOINT] -p [PORT] -d [DB-NAME] -U [USERNAME] -W

    You should be prompted to put a password. Use the password listed above.


# Application Setup Instructions

Once you have the required software downloaded and you have successfully connected to the database, then you are more than halfway completed. 

Start by running the following docker commands in your terminal/command line to get the backend server up and running in the following order

1. docker build -t fastapi-app .
2. docker run -p 8000:8000 -e DATABASE_URL="postgresql+psycopg2://cse6242team:cse6242dva1014@cse6242db.ct4oiyksy2ip.us-east-2.rds.amazonaws.com:5432/postgres" fastapi-app

The first command will build the docker image in your docker desktop and the second command will create the docker container that will run the backend server. You should be able to see this within your docker desktop

Once the backend server is up and running, please move into the web-app/frontend file directory. Here you will do run the following commands:
1. npm install (this need to be run only once)
2. npm run dev. 

The command will turn on the front end server and the visualization will be available at http://localhost:5173.

You now have access to the visualization!

    