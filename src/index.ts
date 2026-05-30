import { setUser, readConfig } from "./config";
import { CommandsRegistry, handleUnFollow, handlerLogin, registerCommand, runCommand, handleRegister, handleReset, handleUsers, handleAggregate, handleAddFeed, handleFeeds, handleFollow, handleFollowing, middlewareLoggedIn, handleBrowse } from "./commands";
import argv from "node:process";

async function main() {
  const registry: CommandsRegistry = {};
  registerCommand(registry, 'login', handlerLogin);
  registerCommand(registry, 'register', handleRegister);
  registerCommand(registry, 'reset', handleReset);
  registerCommand(registry, 'users', handleUsers);
  registerCommand(registry, 'agg', handleAggregate);
  registerCommand(registry, 'addfeed', middlewareLoggedIn(handleAddFeed));
  //console.log(`registered commands: ${registry["addfeed"]}`);
  registerCommand(registry, 'feeds', handleFeeds);
  registerCommand(registry, 'follow', middlewareLoggedIn(handleFollow));
  registerCommand(registry, 'following', middlewareLoggedIn(handleFollowing));
  registerCommand(registry, 'unfollow', middlewareLoggedIn(handleUnFollow));
  registerCommand(registry, 'browse', middlewareLoggedIn(handleBrowse));
  //console.log(argv.argv);

  argv.argv.shift(); // Remove node executable path
  argv.argv.shift(); // Remove script path

  if (argv.argv.length === 0) {
    throw new Error("not enough arguements provided. expected atleast a command name.");
  }
  const cmdName = argv.argv[0];
  const args = argv.argv.slice(1);
  await runCommand(registry, cmdName, ...args);
  process.exit(0)
}

main();